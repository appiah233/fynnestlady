import { expect, test } from "@playwright/test";

test("an unconfigured admin overview uses unavailable states, not fake counts", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/admin");
  const panel = page.getByRole("region", { name: "Shop insights" });
  await expect(panel).toBeVisible();
  await expect(panel.getByText("Visitors", { exact: true })).toBeVisible();
  await expect(panel.getByText("Active carts", { exact: true })).toBeVisible();
  await expect(panel.getByText("Verified sales", { exact: true })).toBeVisible();
  await expect(panel.getByText("Payment reporting is off. No live checkout.")).toBeVisible();
  await expect(panel.getByText("Optional tracking is off.", { exact: true })).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  await panel.screenshot({ path: "test-results/shop-insights-mobile.png" });
});

test("disabled storefront has no optional analytics controls or data collection", async ({ page, request }) => {
  let activity = 0;
  page.on("request", (r) => { if (r.url().endsWith("/api/shop-insights")) activity++; });
  await page.goto("/shop");
  await expect(page.getByRole("button", { name: "Analytics preferences" })).toHaveCount(0);
  expect(activity).toBe(0);
  expect((await request.post("/api/shop-insights", { data: {} })).status()).toBe(404);
});
