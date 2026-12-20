"use client";

import { CatalogBrowser } from "@/components/shop/catalog-browser";
import type { Product } from "@/lib/data/products";

export function ShopClient({
  products,
  initialCategory = "",
  initialConcern = "",
  initialQuery = "",
}: {
  products: Product[];
  initialCategory?: string;
  initialConcern?: string;
  initialQuery?: string;
}) {
  return (
    <CatalogBrowser
      products={products}
      initialCategory={initialCategory}
      initialConcern={initialConcern}
      initialQuery={initialQuery}
      heading={initialCategory || "Fynnestlady Skincare"}
      subtitle="Personalised skincare formulated with 12 years of experience in complexion care, gentle exfoliation, and everyday radiance."
      showBreadcrumb
    />
  );
}
