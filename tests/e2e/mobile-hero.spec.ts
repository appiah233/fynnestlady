import { expect, test } from "@playwright/test";

for (const width of [320, 390, 767]) {
  test(`catalogue hero and trust strip fit a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");

    const hero = page.getByRole("region", { name: "Fynnestlady Skincare" });
    const photo = await hero.getByRole("img", { name: /editorial campaign/i }).boundingBox();
    const heading = await hero.getByRole("heading", { level: 1 }).boundingBox();
    expect(photo).not.toBeNull();
    expect(heading).not.toBeNull();
    expect(photo!.y + photo!.height).toBeLessThanOrEqual(heading!.y);
    await expect(hero.getByRole("link", { name: "Shop Collection" })).toHaveAttribute("href", "#catalog-grid");
    await expect(hero.getByRole("link", { name: "Skincare Consultation" })).toHaveAttribute("href", "/contact?topic=skincare-routine");

    const promises = page.getByRole("region", { name: "Fynnestlady store promises" });
    await expect(promises.getByRole("link", { name: /personal skincare guidance/i })).toBeVisible();
    const actual = await promises.evaluate((section) => {
      const track = section.querySelector(".trust-marquee-track")!;
      const visible = Array.from(section.querySelectorAll(".trust-marquee-items > div"))
        .filter((child) => child.getClientRects().length);
      return {
        animation: getComputedStyle(track).animationName,
        visible: visible.length,
        fits: visible.every((child) => {
          const box = child.getBoundingClientRect();
          return box.left >= 0 && box.right <= window.innerWidth && child.scrollWidth <= child.clientWidth;
        }),
        noPageOverflow: document.documentElement.scrollWidth <= window.innerWidth,
      };
    });
    expect(actual).toEqual({ animation: "none", visible: 4, fits: true, noPageOverflow: true });
  });
}

test("desktop keeps the editorial photo behind the hero and respects reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/shop");
  const hero = page.getByRole("img", { name: /editorial campaign/i });
  const photo = await hero.boundingBox();
  const heading = await page.getByRole("heading", { level: 1 }).boundingBox();
  expect(photo).not.toBeNull();
  expect(heading).not.toBeNull();
  expect(photo!.y + photo!.height).toBeGreaterThan(heading!.y);
  const track = page.locator(".trust-marquee-track");
  await expect(track).toHaveCSS("animation-name", "trust-marquee");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(track).toHaveCSS("animation-name", "none");
  await expect(page.locator(".trust-marquee-dup")).toBeHidden();
});
