import { fetchAllProducts } from "@/lib/data/products.server";
import { ShopClient } from "./shop-client";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    concern?: string;
    q?: string;
    view?: string;
  }>;
}) {
  const [products, params] = await Promise.all([
    fetchAllProducts(),
    searchParams,
  ]);

  return (
    <ShopClient
      products={products}
      initialCategory={params?.category ?? ""}
      initialConcern={params?.concern ?? ""}
      initialQuery={params?.q ?? ""}
    />
  );
}
