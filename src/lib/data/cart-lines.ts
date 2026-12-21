import type { Product } from "./products";

export type CartItem = {
  productId: string;
  product: Product;
  variantId: string;
  quantity: number;
};

/** Merge only the stable product and variant IDs, never display names or SKUs. */
export function addCartLine(items: CartItem[], product: Product, variantId: string, quantity: number): CartItem[] {
  if (!Number.isSafeInteger(quantity) || quantity < 1) return items;
  const existing = items.find((item) => item.productId === product.id && item.variantId === variantId);
  if (!existing) return [...items, { productId: product.id, product, variantId, quantity }];
  const next = existing.quantity + quantity;
  if (!Number.isSafeInteger(next)) return items;
  return items.map((item) => item === existing ? { ...item, product, quantity: next } : item);
}
