import { describe, expect, it } from "vitest";
import { locales, routing } from "@/i18n/routing";

describe("localized pathnames", () => {
  it("every localized path defines all locales", () => {
    for (const [internal, value] of Object.entries(routing.pathnames)) {
      if (typeof value === "string") continue;
      expect(Object.keys(value).sort(), internal).toEqual([...locales].sort());
    }
  });

  it("paths are unique per locale and URL-safe", () => {
    for (const locale of locales) {
      const paths = Object.values(routing.pathnames).map((v) => (typeof v === "string" ? v : v[locale]));
      expect(new Set(paths).size).toBe(paths.length);
      for (const p of paths) expect(p).toMatch(/^\/[a-z0-9\-/[\]]*$/);
    }
  });
});
