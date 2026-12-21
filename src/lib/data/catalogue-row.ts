import type { Product, ProductConcern, ProductVariant, SkinType } from "./products";

export type CatalogueVariantRow = {
  id: string;
  legacy_cart_id?: string | null;
  sku: string;
  name: string;
  size?: string | null;
  price_minor: number | string;
  compare_at_price_minor?: number | string | null;
  stock?: number | null;
  status: string;
  sort_order?: number;
};

export type CatalogueProductRow = {
  id: string;
  legacy_cart_id?: string | null;
  slug: string;
  name: string;
  subtitle?: string | null;
  category?: string | null;
  concerns?: string[] | null;
  skin_types?: string[] | null;
  image_url?: string | null;
  badge?: "new" | "bestseller" | "limited" | null;
  stock_status?: "in-stock" | "low" | "out-of-stock" | null;
  description?: string | null;
  benefits?: string[] | null;
  key_ingredients?: string[] | null;
  how_to_use?: string[] | null;
  warnings?: string | null;
  delivery?: string | null;
  is_fixture?: boolean | null;
  product_variants?: CatalogueVariantRow[] | null;
};

export function mapCatalogueRow(row: CatalogueProductRow, legacyCartIds = false): Product {
  const variants: ProductVariant[] = [...(row.product_variants ?? [])]
    .sort((first, second) => (first.sort_order ?? 0) - (second.sort_order ?? 0))
    .map((variant) => ({
      id: legacyCartIds && row.legacy_cart_id && variant.legacy_cart_id ? variant.legacy_cart_id : variant.id,
      sku: variant.sku,
      name: variant.name,
      size: variant.size ?? "Standard",
      price: Number(variant.price_minor ?? 0),
      compareAtPrice: variant.compare_at_price_minor == null
        ? undefined : Number(variant.compare_at_price_minor),
      stock: Number(variant.stock ?? 0),
    }));
  return {
    id: legacyCartIds ? row.legacy_cart_id ?? row.id : row.id,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle ?? undefined,
    category: row.category || "Skincare",
    concerns: (row.concerns as ProductConcern[]) ?? ["everyday"],
    skinTypes: (row.skin_types as SkinType[]) ?? ["all"],
    price: variants[0]?.price ?? 0,
    compareAtPrice: variants[0]?.compareAtPrice,
    image: row.image_url || "/images/products/product-1.jpeg",
    badge: row.badge ?? undefined,
    stockStatus: row.stock_status ?? "in-stock",
    description: row.description || "",
    benefits: row.benefits ?? [],
    keyIngredients: row.key_ingredients ?? [],
    howToUse: row.how_to_use ?? [],
    warnings: row.warnings ?? "For external use only.",
    delivery: row.delivery || "Available for nationwide delivery across Ghana and international shipping worldwide.",
    variants,
    fixture: row.is_fixture ?? false,
  };
}
