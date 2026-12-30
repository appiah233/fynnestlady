import { expect, test } from "@playwright/test";

for (const width of [320, 390, 768, 1440]) {
  test(`public privacy notice is reachable and readable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const privacyLink = page.getByRole("contentinfo").getByRole("link", { name: "Privacy Policy", exact: true });
    await expect(privacyLink).toHaveAttribute("href", "/privacy");
    await privacyLink.focus();
    await expect(privacyLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(page).toHaveTitle("Privacy Policy | Fynnestlady Skincare");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeVisible();
    await expect(main.getByRole("heading", { name: /accounts and google sign-in/i })).toBeVisible();
    await expect(main.getByRole("link", { name: "Google account connections" })).toHaveAttribute("href", "https://myaccount.google.com/connections");
    await expect(main.getByRole("link", { name: "customer contact page" })).toHaveAttribute("href", "/contact");
    await expect(main.getByRole("link", { name: "theewizzla@gmail.com" })).toHaveAttribute("href", "mailto:theewizzla@gmail.com");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
}

test("privacy policy is public and preserves browser security headers", async ({ request }) => {
  const response = await request.get("/privacy", { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
});
