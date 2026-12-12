import { describe, expect, it } from "vitest";
import { buildRobots } from "@/lib/seo/robots";
import { buildSitemap, SITEMAP_PAGES } from "@/lib/seo/sitemap";
import { routing } from "@/i18n/routing";

describe("sitemap", () => {
  const map = buildSitemap([{ pl: "szpula-25-km", en: "spool-25-km" }]);

  it("lists every static page in every language with x-default", () => {
    expect(map.length).toBe(SITEMAP_PAGES.length * routing.locales.length + 2);
    const home = map.find((e) => e.url.endsWith("/pl"))!;
    expect(Object.keys(home.alternates!.languages!)).toHaveLength(routing.locales.length + 1);
    expect(home.alternates!.languages!["x-default"]).toMatch(/\/pl$/);
  });

  it("uses localized paths and product slugs only for translated languages", () => {
    const urls = map.map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/pl/sklep"))).toBe(true);
    const product = map.filter((e) => /szpula-25-km|spool-25-km/.test(e.url));
    expect(product).toHaveLength(2);
    expect(product[0].alternates!.languages).toMatchObject({ "x-default": expect.stringContaining("szpula-25-km") });
    expect(urls.some((u) => /\/(account|konto|koszyk|admin)/.test(u))).toBe(false);
  });
});

describe("robots", () => {
  it("blocks everything outside production", () => {
    expect(buildRobots(false).rules).toEqual([{ userAgent: "*", disallow: "/" }]);
  });

  it("blocks admin, account, cart and checkout in every language", () => {
    const rules = buildRobots(true).rules as { disallow: string[] }[];
    expect(rules[0].disallow).toEqual(expect.arrayContaining(["/api/", "/*/admin", "/pl/konto", "/pl/koszyk", "/pl/zamowienie", "/en/account"]));
    expect((rules[0] as unknown as { allow: string[] }).allow).toEqual(["/", "/api/datasheet/"]);
  });
});
