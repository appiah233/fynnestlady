import { expect, test } from "@playwright/test";

for (const width of [320, 390, 768, 1440]) {
  test(`admin workspace is responsive and navigable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1080 });
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Shop overview", exact: true })).toBeVisible();
    const assertNoOverflow = async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    };
    await assertNoOverflow();
    await page.getByRole("button", { name: /Review stock/ }).click();
    await expect(page.getByRole("heading", { name: "Catalogue", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Catalogue", exact: true })).toBeFocused();
    await expect(page.getByLabel("Filter by stock status")).toHaveValue("attention");
    await expect(page.getByText("No matching listings", { exact: true })).toBeVisible();
    await page.getByLabel("Filter by stock status").selectOption("all");
    await expect(page.getByText("No matching listings", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add New Listing" }).first()).toBeVisible();
    await assertNoOverflow();
    await page.getByRole("tab", { name: "Promotions" }).click();
    await expect(page.getByRole("heading", { name: "Promotions", exact: true })).toBeVisible();
    await assertNoOverflow();
    await page.getByRole("tab", { name: "Inbox" }).click();
    await expect(page.getByText("Customer inbox unavailable", { exact: true })).toBeVisible();
    await assertNoOverflow();
    await page.getByRole("tab", { name: "Shop insights" }).click();
    await expect(page.getByRole("region", { name: "Shop insights" })).toBeVisible();
    await expect(page.getByText("Payment reporting is off. No live checkout.", { exact: true })).toBeVisible();
    await assertNoOverflow();
  });
}

test("keyboard switches and focuses tabs; add listing remains reachable", async ({ page }) => {
  await page.goto("/admin");
  const overview = page.getByRole("tab", { name: "Overview" });
  await overview.focus();
  await page.keyboard.press("ArrowRight");
  const catalogue = page.getByRole("tab", { name: "Catalogue" });
  await expect(catalogue).toBeFocused();
  await expect(catalogue).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Add New Listing" }).first().click();
  await expect(page.getByRole("form", { name: "Add New Listing" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Add New Listing", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Back to catalogue" }).click();
  await expect(page.getByRole("form", { name: "Add New Listing" })).toHaveCount(0);
  await catalogue.focus();
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Shop insights" })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(overview).toBeFocused();
});
