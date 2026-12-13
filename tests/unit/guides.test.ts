import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { locales, routing } from "@/i18n/routing";
import { GUIDE_KEYS, parseGuide, parseInternalLink } from "@/lib/guides/parse";
import { buildSitemap } from "@/lib/seo/sitemap";

const load = (locale: string, key: (typeof GUIDE_KEYS)[number]) =>
  parseGuide(key, readFileSync(join(process.cwd(), "content", "guides", locale, `${key}.md`), "utf8"));

describe("parseGuide", () => {
  it("reads front matter with colons in values and the body", () => {
    const g = parseGuide("fibre-drone", "---\nslug: a-b\ntitle: X: Y\ndescription: D\nupdated: 2026-01-01\n---\n\n# Body\n");
    expect(g).toMatchObject({ slug: "a-b", title: "X: Y", description: "D", updated: "2026-01-01", body: "# Body" });
  });

  it("rejects missing fields", () => {
    expect(() => parseGuide("fibre-drone", "---\nslug: a\n---\nx")).toThrow(/title/);
  });

  it("recognises internal links", () => {
    expect(parseInternalLink("route:/shop")).toEqual({ kind: "route", href: "/shop" });
    expect(parseInternalLink("guide:spool-length")).toEqual({ kind: "guide", key: "spool-length" });
    expect(parseInternalLink("guide:unknown")).toBeNull();
    expect(parseInternalLink("https://example.com")).toBeNull();
  });
});

describe.each(locales)("guides in %s", (locale) => {
  const guides = GUIDE_KEYS.map((key) => load(locale, key));

  it("exist for every key with unique, URL-safe slugs and a valid date", () => {
    expect(new Set(guides.map((g) => g.slug)).size).toBe(GUIDE_KEYS.length);
    for (const g of guides) {
      expect(g.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(g.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(g.description.length, g.key).toBeLessThanOrEqual(220);
    }
  });

  it("only link to existing pages and guides", () => {
    const internal = Object.keys(routing.pathnames);
    for (const g of guides) {
      for (const [, href] of g.body.matchAll(/\]\(([^)\s]+)\)/g)) {
        const link = parseInternalLink(href);
        expect(link, `${g.key}: ${href}`).not.toBeNull();
        if (link?.kind === "route") expect(internal, `${g.key}: ${href}`).toContain(link.href);
      }
    }
  });

  it("follow the tone of voice", () => {
    for (const g of guides) {
      const text = `${g.title}\n${g.description}\n${g.body}`;
      expect(text.includes("!"), g.key).toBe(false);
      expect(text, g.key).not.toMatch(/bojow|kamikaze|zabójcz/i);
    }
  });
});

describe("guides in the sitemap", () => {
  it("lists each translated guide with hreflang alternates", () => {
    const map = buildSitemap([], [{ pl: "poradnik", en: "guide" }]);
    const entries = map.filter((e) => /\/(poradniki|guides)\/(poradnik|guide)$/.test(e.url));
    expect(entries).toHaveLength(2);
    expect(entries[0].alternates!.languages).toMatchObject({ "x-default": expect.stringContaining("/pl/poradniki/poradnik") });
  });
});
