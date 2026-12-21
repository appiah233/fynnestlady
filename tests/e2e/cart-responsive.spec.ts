import { expect, test } from "@playwright/test";

for (const width of [320, 390, 1440]) {
  test(`populated cart fits and persists at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/shop/eden-bliss-deluxe-soap");
    await page.getByRole("button", { name: "Add to Cart", exact: true }).first().click();
    await page.goto("/cart");
    await expect(page.getByRole("link", { name: "Eden Bliss Deluxe Soap", exact: true }).first()).toBeVisible();

    async function expectNoHorizontalOverflow() {
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
    }

    await expectNoHorizontalOverflow();
    await page.reload();
    await expect(page.getByRole("link", { name: "Eden Bliss Deluxe Soap", exact: true }).first()).toBeVisible();
    await expectNoHorizontalOverflow();
  });
}
