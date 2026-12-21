import assert from "node:assert/strict";
import { test } from "node:test";
import { addCartLine } from "../src/lib/data/cart-lines.ts";
import { mapCatalogueRow } from "../src/lib/data/catalogue-row.ts";
import { VERIFIED_PRODUCTS } from "../src/lib/data/products.ts";

test("owner-approved import aliases preserve a saved fixture cart line while admin uses database IDs", () => {
  const prior = VERIFIED_PRODUCTS[0];
  const priorVariant = prior.variants[0];
  const row = {
    id: "00000000-0000-0000-0000-000000000010",
    legacy_cart_id: prior.id, slug: prior.slug, name: prior.name,
    product_variants: [{
      id: "00000000-0000-0000-0000-000000000020",
      legacy_cart_id: priorVariant.id, sku: priorVariant.sku,
      name: priorVariant.name, price_minor: priorVariant.price + 5,
    }],
  };
  assert.equal(mapCatalogueRow(row).id, row.id);
  assert.equal(mapCatalogueRow(row).variants[0].id, row.product_variants[0].id);
  const publicProduct = mapCatalogueRow(row, true);
  const saved = addCartLine([], prior, priorVariant.id, 2);
  const merged = addCartLine(saved, publicProduct, publicProduct.variants[0].id, 1);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].quantity, 3);
  assert.equal(merged[0].product.variants[0].price, priorVariant.price + 5);
  // Renames and equal SKUs with no approved alias never merge unrelated items.
  const unrelated = mapCatalogueRow({ ...row, legacy_cart_id: null }, true);
  assert.equal(addCartLine(saved, unrelated, unrelated.variants[0].id, 1).length, 2);
  assert.equal(saved[0].quantity, 2);
});
