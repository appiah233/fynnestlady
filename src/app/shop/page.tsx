import { fetchAllProducts } from "@/lib/data/products.server";
import { ShopClient } from "./shop-client";

export const dynamic = "force-dynamic";

export default async function ShopPage() {
  const products = await fetchAllProducts();
  return <ShopClient products={products} />;
}
