import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import { routing, type AppLocale } from "@/i18n/routing";
import { GUIDE_KEYS, parseGuide, type Guide, type GuideKey, type GuideMeta, type GuideSlugs } from "./parse";

async function readGuide(locale: AppLocale, key: GuideKey): Promise<Guide | null> {
  const file = path.join(process.cwd(), "content", "guides", locale, `${key}.md`);
  const raw = await readFile(file, "utf8").catch(() => null);
  return raw == null ? null : parseGuide(key, raw);
}

/** All guides available in a language, in the fixed order of GUIDE_KEYS (no Polish fallback: no duplicate content). */
export async function getGuides(locale: AppLocale): Promise<Guide[]> {
  "use cache";
  cacheLife("days");
  const guides = await Promise.all(GUIDE_KEYS.map((key) => readGuide(locale, key)));
  return guides.filter((g): g is Guide => g != null);
}

export async function getGuideList(locale: AppLocale): Promise<GuideMeta[]> {
  return (await getGuides(locale)).map(({ key, slug, title, description, updated }) => ({ key, slug, title, description, updated }));
}

/** Per-language slugs of every guide (hreflang, sitemap, language switcher). */
export async function getGuideSlugMaps(): Promise<Record<GuideKey, GuideSlugs>> {
  "use cache";
  cacheLife("days");
  const maps = Object.fromEntries(GUIDE_KEYS.map((k) => [k, {}])) as Record<GuideKey, GuideSlugs>;
  for (const locale of routing.locales) {
    for (const g of await getGuides(locale)) maps[g.key][locale] = g.slug;
  }
  return maps;
}

export async function getGuideBySlug(locale: AppLocale, slug: string) {
  const guide = (await getGuides(locale)).find((g) => g.slug === slug);
  if (!guide) return null;
  const slugs = (await getGuideSlugMaps())[guide.key];
  return { guide, slugs };
}
