import "server-only";

import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, publicSupabaseConfig } from "@/lib/env";
import {
  VERIFIED_PRODUCTS,
  type Product,
} from "@/lib/data/products";
import { durableCatalogueEnabled, listDurableStorefrontProducts } from "@/lib/data/catalogue-durable.server";
import { mapCatalogueRow, type CatalogueProductRow } from "@/lib/data/catalogue-row";
import { listManagedProducts } from "@/lib/data/store.server";

type CatalogueCache = {
  products: Product[];
  expiresAt: number;
  inFlight?: Promise<Product[]>;
  lookup?: symbol;
};

const globalForCatalogue = globalThis as unknown as {
  __fynnestladyCatalogueCache?: CatalogueCache;
};

const CATALOGUE_CACHE_TTL_MS = 60_000;
const FALLBACK_CACHE_TTL_MS = 30_000;
const SUPABASE_TIMEOUT_MS = 4_000;

async function loadFallbackProducts(): Promise<Product[]> {
  try {
    const managed = await listManagedProducts();
    if (managed.length > 0) {
      return managed;
    }
  } catch (fallbackError) {
    console.error(
      "[catalogue] Managed fallback store failed; serving verified catalogue:",
      fallbackError instanceof Error ? fallbackError.message : String(fallbackError)
    );
  }
  return structuredClone(VERIFIED_PRODUCTS);
}

/** Clears the in-process server catalogue cache (called after admin mutations). */
export function invalidateCatalogueCache(): void {
  globalForCatalogue.__fynnestladyCatalogueCache = undefined;
}

/**
 * Server-only catalogue reader with `globalThis` caching across Next.js RSC route bundles.
 */
export async function fetchAllProducts(): Promise<Product[]> {
  const durable = durableCatalogueEnabled();
  if (!durable && !isSupabaseConfigured()) {
    return loadFallbackProducts();
  }

  const now = Date.now();
  const cached = globalForCatalogue.__fynnestladyCatalogueCache;
  if (cached && cached.expiresAt > now) {
    return cached.products;
  }
  if (cached?.inFlight) {
    return cached.inFlight;
  }

  const lookup = Symbol("catalogue lookup");
  const cacheIfCurrent = (products: Product[], ttlMs: number) => {
    if (globalForCatalogue.__fynnestladyCatalogueCache?.lookup === lookup) {
      globalForCatalogue.__fynnestladyCatalogueCache = { products, expiresAt: Date.now() + ttlMs };
    }
  };

  const requestPromise = (async (): Promise<Product[]> => {
    try {
      const loadSupabaseProducts = async () => {
        const { url, publishableKey } = publicSupabaseConfig();
        const supabase = createClient(url, publishableKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data, error } = await supabase
          .from("products")
          .select(
            "id, slug, name, category, concerns, skin_types, image_url, badge, stock_status, description, benefits, key_ingredients, how_to_use, warnings, delivery, is_fixture, product_variants(id, sku, name, size, price_minor, compare_at_price_minor, stock, status)"
          )
          .eq("status", "active")
          .order("created_at", { ascending: true })
          .abortSignal(AbortSignal.timeout(SUPABASE_TIMEOUT_MS));
        if (error) throw error;
        return ((data ?? []) as unknown as CatalogueProductRow[]).map((row) => mapCatalogueRow(row));
      };
      // A deployment cannot read a separate Supabase project from its writer.
      const result = durable ? await listDurableStorefrontProducts() : await loadSupabaseProducts();

      if (result.length === 0 && !durable) {
        console.warn(
          "[catalogue] Supabase returned 0 active products; serving fallback catalogue."
        );
        const fallback = await loadFallbackProducts();
        cacheIfCurrent(fallback, FALLBACK_CACHE_TTL_MS);
        return fallback;
      }

      cacheIfCurrent(result, CATALOGUE_CACHE_TTL_MS);
      return result;
    } catch (error) {
      if (durable) {
        if (globalForCatalogue.__fynnestladyCatalogueCache?.lookup === lookup) invalidateCatalogueCache();
        throw new Error("Durable catalogue reader is unavailable.");
      }
      console.error(
        "[catalogue] Supabase product fetch failed; serving fallback catalogue:",
        error instanceof Error ? error.message : String(error)
      );
      const fallback = await loadFallbackProducts();
      cacheIfCurrent(fallback, FALLBACK_CACHE_TTL_MS);
      return fallback;
    }
  })();

  globalForCatalogue.__fynnestladyCatalogueCache = {
    products: cached?.products ?? VERIFIED_PRODUCTS,
    expiresAt: 0,
    inFlight: requestPromise,
    lookup,
  };

  return requestPromise;
}

export async function fetchProductBySlug(
  slug: string
): Promise<Product | undefined> {
  const all = await fetchAllProducts();
  return all.find((p) => p.slug === slug);
}
