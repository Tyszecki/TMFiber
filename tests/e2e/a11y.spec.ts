import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Key storefront pages (Polish and Ukrainian, which uses Cyrillic and a different layout width). */
const PAGES = [
  "/pl",
  "/pl/sklep",
  "/pl/produkt/szpula-swiatlowodowa-5-km",
  "/pl/koszyk",
  "/pl/zamowienie",
  "/pl/hurt",
  "/pl/faq",
  "/pl/kontakt",
  "/pl/odstapienie-od-umowy",
  "/pl/konto/logowanie",
  "/pl/konto/rejestracja",
  "/uk",
  "/uk/mahazyn",
  "/en/contact",
];

for (const path of PAGES) {
  test(`no WCAG 2.1 AA violations: ${path}`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status(), `HTTP status of ${path}`).toBeLessThan(400);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`);
    expect(summary, summary.join("\n")).toEqual([]);
  });
}

test("keyboard: skip link moves focus to the main content", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard navigation is checked on desktop");
  await page.goto("/pl");
  await page.keyboard.press("Tab");
  const skip = page.locator("a[href='#content']");
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#content$/);
});
