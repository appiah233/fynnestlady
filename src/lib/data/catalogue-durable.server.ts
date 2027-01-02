import "server-only";

import { randomUUID, X509Certificate } from "node:crypto";
import { Pool, type PoolClient } from "pg";
import type { AdminSession } from "@/lib/auth/admin.server";
import {
  catalogueObjectKey, catalogueStorageOrigin, downloadCatalogueObject, uploadCatalogueObject,
} from "./catalogue-storage.server";
import { CATALOGUE_UUID, catalogueImageId, catalogueImagePath, isBundledProductPhoto } from "./catalogue-images";
import { WATERMARK_VERSION } from "./photography-watermark";
import { mapCatalogueRow, type CatalogueProductRow } from "./catalogue-row";
import {
  createManagedProduct,
  updateManagedProduct,
  StoreValidationError,
} from "./store.server";
import type { Product } from "./products";

export class CatalogueUnavailable extends Error {}

let pool: Pool | undefined;
export function durableCatalogueEnabled(): boolean {
  return process.env.FYNNEST_DURABLE_CATALOGUE === "true";
}

function database() {
  if (pool) return pool;
  const input = process.env.CATALOGUE_DATABASE_URL?.trim();
  if (!input) throw new CatalogueUnavailable();
  let url: URL;
  try { url = new URL(input); } catch { throw new CatalogueUnavailable(); }
  if (!["postgres:", "postgresql:"].includes(url.protocol) ||
      !url.hostname || !url.username || !url.password || url.pathname.length < 2) {
    throw new CatalogueUnavailable();
  }
  // Supabase publishes a private database CA that is not in Node’s default trust store.
  // Scope it to this pool only; keep certificate and hostname verification enabled.
  const ca = process.env.CATALOGUE_DATABASE_CA_PEM?.trim();
  if (ca) {
    try { new X509Certificate(ca); } catch { throw new CatalogueUnavailable(); }
  }
  pool = new Pool({
    host: url.hostname,
    port: url.port ? Number(url.port) : 5432,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    ssl: { rejectUnauthorized: true, ...(ca ? { ca } : {}) },
    max: 2,
    connectionTimeoutMillis: 4_000,
    idleTimeoutMillis: 10_000,
  });
  pool.on("error", () => {});
  return pool;
}

async function withCatalogueDatabase<T>(work: (client: PoolClient) => Promise<T>, write = false): Promise<T> {
  try {
    const client = await database().connect();
    try {
      await client.query("begin");
      await client.query("set local statement_timeout = '5000ms'");
      await client.query("set local lock_timeout = '3000ms'");
      const permitted = await client.query<{ allowed: boolean }>(
        `select not (r.rolsuper or r.rolbypassrls or r.rolcreaterole or r.rolcreatedb or r.rolreplication)
             and pg_has_role(current_user, 'fynnest_catalogue_writer', 'USAGE')
             and not has_table_privilege('public.products', 'DELETE,TRUNCATE,TRIGGER')
             and exists (select 1 from private.catalogue_activation where storage_origin=$1)
             as allowed
           from pg_roles r where r.rolname = current_user`,
        [catalogueStorageOrigin()],
      );
      if (permitted.rows[0]?.allowed !== true) throw new CatalogueUnavailable();
      // Serialize catalogue edits and slug selection across all instances.
      if (write) await client.query("select pg_advisory_xact_lock(948216501)");
      const result = await work(client);
      await client.query("commit");
      return result;
    } catch (error) {
      await client.query("rollback").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    if (error instanceof StoreValidationError) throw error;
    const violation = error as { code?: string; constraint?: string } | null;
    if (violation?.code === "23505" && violation.constraint === "products_slug_key") {
      throw new StoreValidationError("A product with this slug already exists.", {
        slug: "A product with this slug already exists.",
      });
    }
    if (violation?.code === "23505" && violation.constraint === "product_variants_sku_key") {
      throw new StoreValidationError("A variant with this SKU already exists.", {
        variants: "Each variant needs a unique SKU.",
      });
    }
    throw new CatalogueUnavailable();
  }
}

async function readProducts(client: PoolClient, id?: string, publicIds = false): Promise<Product[]> {
  const result = await client.query<CatalogueProductRow>(
    `select p.id, p.legacy_cart_id, p.slug, p.name, p.subtitle, p.category, p.concerns, p.skin_types, p.image_url,
          p.badge, p.stock_status, p.description, p.benefits, p.key_ingredients, p.how_to_use,
          p.warnings, p.delivery, p.is_fixture,
          coalesce((
            select json_agg(json_build_object(
              'id', v.id, 'legacy_cart_id', v.legacy_cart_id, 'sku', v.sku, 'name', v.name, 'size', v.size,
              'price_minor', v.price_minor, 'compare_at_price_minor', v.compare_at_price_minor,
              'stock', v.stock, 'status', v.status, 'sort_order', v.sort_order
            ) order by v.sort_order, v.created_at, v.id)
              from public.product_variants v where v.product_id = p.id and v.status = 'active'
          ), '[]'::json) as product_variants
       from public.products p where p.status = 'active'${id ? " and p.id = $1::uuid" : ""}
       order by p.created_at, p.id`,
    id ? [id] : [],
  );
  return result.rows.map((row) => mapCatalogueRow(row, publicIds));
}

export function listDurableProducts(): Promise<Product[]> {
  return withCatalogueDatabase((client) => readProducts(client));
}

export function listDurableStorefrontProducts(): Promise<Product[]> {
  return withCatalogueDatabase((client) => readProducts(client, undefined, true));
}

export async function getDurableProductById(id: string): Promise<Product | undefined> {
  if (!CATALOGUE_UUID.test(id)) return undefined;
  return withCatalogueDatabase(async (client) => (await readProducts(client, id))[0]);
}

async function verifyImage(client: PoolClient, value: string): Promise<string> {
  const id = catalogueImageId(value);
  if (value.startsWith("/media/catalogue/")) {
    if (!id || !(await client.query(
      "select 1 from private.catalogue_images where id = $1::uuid and state='ready' and watermark_version=$2", [id, WATERMARK_VERSION],
    )).rows.length) {
      throw new StoreValidationError("Select an available catalogue image.", { image: "Upload the image again." });
    }
    return catalogueImagePath(id);
  }
  if (value.startsWith("/images/products/uploads/")) {
    throw new StoreValidationError("Upload this image to durable storage first.", { image: "Re-upload this local image." });
  }
  if (!isBundledProductPhoto(value)) {
    throw new StoreValidationError("Upload or select a protected product image.", { image: "External image URLs are not supported. Upload the original photograph." });
  }
  return value;
}

function values(product: Product, image: string): unknown[] {
  return [
    product.id, product.slug, product.name, product.subtitle ?? null, product.description,
    product.category, product.concerns, product.skinTypes, image, product.badge ?? null,
    product.stockStatus, product.benefits, product.keyIngredients, product.howToUse,
    Array.isArray(product.warnings) ? product.warnings.join("\n") : product.warnings, product.delivery,
  ];
}

async function persistProduct(client: PoolClient, product: Product, prior?: Product) {
  const image = await verifyImage(client, product.image);
  if (prior) {
    await client.query(
      `update public.products set slug=$2,name=$3,subtitle=$4,description=$5,category=$6,
         concerns=$7,skin_types=$8,image_url=$9,badge=$10,stock_status=$11,benefits=$12,
         key_ingredients=$13,how_to_use=$14,warnings=$15,delivery=$16,updated_at=now()
         where id=$1::uuid and status='active'`,
      values(product, image),
    );
  } else {
    await client.query(
      `insert into public.products
        (id,slug,name,subtitle,description,category,concerns,skin_types,image_url,badge,
         stock_status,benefits,key_ingredients,how_to_use,warnings,delivery,status,is_fixture)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'active',false)`,
      values(product, image),
    );
  }
  const previous = new Set(prior?.variants.map((v) => v.id));
  const kept: string[] = [];
  for (const [i, variant] of product.variants.entries()) {
    const update = previous.has(variant.id);
    if (update && kept.includes(variant.id)) {
      throw new StoreValidationError("A variant cannot be submitted twice.", { variants: "Remove the duplicate variant." });
    }
    const id = update ? variant.id : randomUUID();
    const fields = [id, product.id, variant.sku, variant.name, variant.size,
      variant.price, variant.compareAtPrice ?? null, variant.stock, i];
    if (update) {
      await client.query(
        `update public.product_variants set sku=$3,name=$4,size=$5,price_minor=$6,
         compare_at_price_minor=$7,stock=$8,sort_order=$9,updated_at=now()
         where id=$1::uuid and product_id=$2::uuid and status='active'`, fields,
      );
    } else {
      await client.query(
        `insert into public.product_variants
          (id,product_id,sku,name,size,price_minor,compare_at_price_minor,stock,sort_order,status)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'active')`, fields,
      );
    }
    kept.push(id);
  }
  await client.query(
    `update public.product_variants set status='archived',updated_at=now()
      where product_id=$1::uuid and status='active' and not (id=any($2::uuid[]))`,
    [product.id, kept],
  );
  return (await readProducts(client, product.id))[0];
}

export function createDurableProduct(input: unknown): Promise<Product> {
  return withCatalogueDatabase(async (client) => {
    let next: Product | undefined;
    // Slugs remain reserved for archived/draft rows. Read just their keys for uniqueness.
    const { rows } = await client.query<{ id: string; slug: string }>("select id, slug from public.products");
    await createManagedProduct(input, async (mutate) => {
      const snapshot = { products: rows.map(({ id, slug }) => ({ id, slug }) as Product) };
      const result = mutate(snapshot);
      next = snapshot.products.at(-1);
      return result;
    });
    if (!next) throw new CatalogueUnavailable();
    return persistProduct(client, { ...next, id: randomUUID(), fixture: false });
  }, true);
}

export function updateDurableProduct(id: string, input: unknown): Promise<Product | null> {
  if (!CATALOGUE_UUID.test(id)) return Promise.resolve(null);
  return withCatalogueDatabase(async (client) => {
    const [prior] = await readProducts(client, id);
    if (!prior) return null;
    const next = await updateManagedProduct(id, input, async (mutate) => {
      const { rows } = await client.query<{ id: string; slug: string }>(
        "select id, slug from public.products where id <> $1::uuid", [id],
      );
      return mutate({ products: [prior, ...rows.map(({ id: otherId, slug }) => ({ id: otherId, slug }) as Product)] });
    });
    return next ? persistProduct(client, next, prior) : null;
  }, true);
}

export function archiveDurableProduct(id: string): Promise<boolean> {
  if (!CATALOGUE_UUID.test(id)) return Promise.resolve(false);
  return withCatalogueDatabase(async (client) => {
    await client.query(
      "update public.product_variants set status='archived',updated_at=now() where product_id=$1::uuid and status='active'",
      [id],
    );
    const result = await client.query(
      "update public.products set status='archived',updated_at=now() where id=$1::uuid and status='active'",
      [id],
    );
    return result.rowCount === 1;
  }, true);
}

type VerifiedAdmin = Extract<AdminSession, { authorized: true }>;

export async function saveCatalogueImage(admin: VerifiedAdmin, type: string, content: Buffer): Promise<string> {
  if (admin.mode !== "clerk") throw new CatalogueUnavailable();
  const id = randomUUID();
  const key = catalogueObjectKey(id);
  await withCatalogueDatabase(async (client) => {
    const result = await client.query(
      `insert into private.catalogue_images (id, object_key, creator_subject, content_type, byte_count, watermark_version)
         values ($1, $2, $3, $4, $5, $6)`,
      [id, key, admin.userId, type, content.byteLength, WATERMARK_VERSION],
    );
    if (result.rowCount !== 1) throw new CatalogueUnavailable();
  });
  // Each operation is verified independently. If either fails, the pending
  // record remains for owner audit, but cannot be attached or downloaded.
  await uploadCatalogueObject(admin, key, type, content);
  await withCatalogueDatabase(async (client) => {
    const result = await client.query(
      `update private.catalogue_images i set state='ready'
        where i.id=$1::uuid and i.state='pending' and exists (
          select 1 from storage.objects o
          where o.bucket_id='catalogue-images' and o.name=i.object_key and o.owner_id=i.creator_subject
            and o.metadata->>'size'=i.byte_count::text and o.metadata->>'mimetype'=i.content_type
        )`,
      [id],
    );
    if (result.rowCount !== 1) throw new CatalogueUnavailable();
  });
  return catalogueImagePath(id);
}

export async function readCatalogueImage(id: string, admin?: VerifiedAdmin) {
  if (!CATALOGUE_UUID.test(id)) return undefined;
  const image = await withCatalogueDatabase(async (client) => {
    const result = await client.query<{
      object_key: string; content_type: string; byte_count: number; is_public: boolean;
    }>(
      `select i.object_key, i.content_type, i.byte_count, (i.watermark_version = 1 and exists (
          select 1 from public.products p where p.status='active' and p.image_url=$2
        )) as is_public
          from private.catalogue_images i
          where i.id=$1::uuid and i.state='ready' and ($3::boolean or (i.watermark_version=1 and exists (
            select 1 from public.products p where p.status='active' and p.image_url=$2
          )))`,
      [id, catalogueImagePath(id), admin?.mode === "clerk"],
    );
    return result.rows[0];
  });
  if (!image) return undefined;
  const blob = await downloadCatalogueObject(image.object_key, image.is_public ? undefined : admin);
  if (blob.size !== image.byte_count || blob.type.toLowerCase() !== image.content_type) {
    throw new CatalogueUnavailable();
  }
  return { ...image, blob };
}
