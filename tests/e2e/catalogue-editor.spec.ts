import { expect, test } from "@playwright/test";

const productName = "Eden Bliss Deluxe Soap";

for (const width of [320, 390, 768, 1440]) {
  test(`catalogue listing editor is full-page at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/admin");
    await page.getByRole("tab", { name: "Catalogue" }).click();
    const search = page.getByLabel("Search product listings");
    await search.fill(productName);
    const edit = page.getByRole("button", { name: `Edit ${productName}`, exact: true });
    await edit.click();
    const editor = page.getByRole("region", { name: productName, exact: true });
    const form = page.getByRole("form", { name: productName, exact: true });
    await expect(editor).toBeVisible();
    await expect(editor.getByRole("heading", { name: productName, exact: true })).toBeFocused();
    const back = editor.getByRole("button", { name: "Back to catalogue" });
    const backBox = await back.boundingBox();
    const headerBox = await page.locator("header").first().boundingBox();
    expect(backBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height - 1);
    expect(backBox!.y).toBeLessThan(900);
    await expect(page.getByRole("button", { name: "Back to top", exact: true })).toBeHidden();
    const saveBox = await form.getByRole("button", { name: "Save Changes" }).boundingBox();
    const cancelBox = await form.getByRole("button", { name: "Cancel", exact: true }).boundingBox();
    expect(Math.abs(saveBox!.y - cancelBox!.y)).toBeLessThanOrEqual(1);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(search).toBeHidden();
    await expect(form.getByLabel("Product Name *")).toHaveValue(productName);
    await expect(form.getByRole("heading", { name: "Listing details & pricing" })).toBeVisible();
    await expect(form.getByRole("heading", { name: "Product photography" })).toBeVisible();
    await expect(form.getByRole("heading", { name: "Product information" })).toBeVisible();
    const box = await form.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThan(width >= 1440 ? 1000 : width * 0.7);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    const description = form.getByLabel("Description", { exact: true });
    await expect(description).toHaveValue(/Experience a unique blend/);
    expect((await description.boundingBox())!.height).toBeGreaterThanOrEqual(140);
    const benefits = form.getByLabel("Benefits (one per line)");
    expect((await benefits.boundingBox())!.height).toBeGreaterThanOrEqual(140);
    await description.fill("Unsaved local editor test");
    await form.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(editor).toHaveCount(0);
    await expect(search).toHaveValue(productName);
    await expect(edit).toBeFocused();
    await edit.click();
    await expect(form.getByLabel("Description", { exact: true })).toHaveValue(/Experience a unique blend/);
    await editor.getByRole("button", { name: "Back to catalogue" }).click();
    await expect(edit).toBeFocused();
  });
}

test("workspace navigation asks before discarding an open listing", async ({ page }) => {
  await page.goto("/admin");
  await page.getByRole("tab", { name: "Catalogue" }).click();
  await page.getByRole("button", { name: "Add New Listing" }).first().click();
  const form = page.getByRole("form", { name: "Add New Listing" });
  await form.getByLabel("Product Name *").fill("Unsaved fixture");
  page.once("dialog", dialog => dialog.dismiss());
  await page.getByRole("tab", { name: "Promotions" }).click();
  await expect(form.getByLabel("Product Name *")).toHaveValue("Unsaved fixture");
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("tab", { name: "Promotions" }).click();
  await expect(page.getByRole("heading", { name: "Promotions", exact: true })).toBeVisible();
  await expect(form).toHaveCount(0);
});

test("editor retains unsaved fields on failure and submits original catalogue payload", async ({ page, request }) => {
  const response = await request.get("/api/admin/products");
  expect(response.ok()).toBeTruthy();
  const { products } = await response.json();
  const product = products.find((item: { name: string }) => item.name === productName);
  expect(product).toBeTruthy();
  const newSubtitle = "Local test subtitle";
  const editedIngredients = "Honey, Rose water";
  let writes = 0;

  await page.route(`**/api/admin/products/${product.id}`, async route => {
    expect(route.request().method()).toBe("PATCH");
    const payload = route.request().postDataJSON();
    expect(payload.name).toBe(productName);
    expect(payload.price).toBe(product.price);
    expect(payload.subtitle).toBe(newSubtitle);
    expect(payload.keyIngredients).toEqual(["Honey", "Rose water"]);
    expect(payload.variants[0].id).toBe(product.variants[0].id);
    writes++;
    if (writes === 1) {
      await route.fulfill({ status: 503, json: { error: "Fixture save unavailable." } });
    } else {
      await route.fulfill({ status: 200, json: { product: { ...product, subtitle: newSubtitle, keyIngredients: payload.keyIngredients } } });
    }
  });
  await page.goto("/admin");
  await page.getByRole("tab", { name: "Catalogue" }).click();
  const edit = page.getByRole("button", { name: `Edit ${productName}`, exact: true });
  await edit.click();
  const form = page.getByRole("form", { name: productName });
  await form.getByLabel("Subtitle", { exact: true }).fill(newSubtitle);
  await form.getByLabel("Key Ingredients (comma-separated)").fill(editedIngredients);
  await form.getByRole("button", { name: "Save Changes" }).click();
  await expect(form.getByRole("alert")).toHaveText("Fixture save unavailable.");
  await expect(form.getByLabel("Subtitle", { exact: true })).toHaveValue(newSubtitle);
  await expect(form.getByLabel("Key Ingredients (comma-separated)")).toHaveValue(editedIngredients);
  await form.getByRole("button", { name: "Save Changes" }).click();
  await expect(form).toHaveCount(0);
  await expect(page.getByText(`Saved changes to "${productName}".`, { exact: true })).toBeVisible();
  await expect(edit).toBeFocused();
  expect(writes).toBe(2);
});

test("new listing opens a fresh workspace and creates through the same API", async ({ page, request }) => {
  const response = await request.get("/api/admin/products");
  expect(response.ok()).toBeTruthy();
  const { products } = await response.json();
  const fixture = products[0];
  const name = "Synthetic catalogue editor fixture";
  let writes = 0;
  await page.route("**/api/admin/products", async route => {
    expect(route.request().method()).toBe("POST");
    const payload = route.request().postDataJSON();
    expect(payload.name).toBe(name);
    expect(payload.price).toBe(12345);
    expect(payload.variants).toHaveLength(1);
    writes++;
    await route.fulfill({ status: 201, json: { product: { ...fixture, ...payload, id: "editor-test-fixture", slug: "editor-test-fixture" } } });
  });
  await page.goto("/admin");
  await page.getByRole("tab", { name: "Catalogue" }).click();
  const add = page.getByRole("button", { name: "Add New Listing" }).first();
  await add.click();
  const form = page.getByRole("form", { name: "Add New Listing" });
  await expect(form.getByLabel("Product Name *")).toHaveValue("");
  await form.getByLabel("Product Name *").fill(name);
  await form.getByLabel("Sale / Selling Price (GH₵) *").fill("123.45");
  await form.getByRole("button", { name: "Create Listing" }).click();
  await expect(form).toHaveCount(0);
  await expect(page.getByText(`Created new listing "${name}".`, { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: `Edit ${name}` })).toBeVisible();
  await expect(add).toBeFocused();
  expect(writes).toBe(1);
});
