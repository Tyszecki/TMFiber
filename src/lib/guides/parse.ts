import type { AppLocale } from "@/i18n/routing";

/**
 * Guide articles ("Poradniki"): Markdown files in content/guides/{locale}/{key}.md.
 * The key is shared by all languages (it links translations for hreflang); the slug
 * in the front matter is the public, localized URL segment.
 */
export const GUIDE_KEYS = [
  "fibre-drone",
  "fpv-fibre-kit",
  "spool-length",
  "fibre-vs-radio",
  "spool-lengths-overview",
  "fibre-parameters",
] as const;
export type GuideKey = (typeof GUIDE_KEYS)[number];

export type GuideMeta = { key: GuideKey; slug: string; title: string; description: string; updated: string };
export type Guide = GuideMeta & { body: string };
export type GuideSlugs = Partial<Record<AppLocale, string>>;

const REQUIRED = ["slug", "title", "description", "updated"] as const;

/** Parses `key: value` front matter (only the first colon separates key and value). Pure; unit-tested. */
export function parseGuide(key: GuideKey, raw: string): Guide {
  const match = raw.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) throw new Error(`Guide ${key}: missing front matter`);
  const meta: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  for (const field of REQUIRED) if (!meta[field]) throw new Error(`Guide ${key}: missing "${field}"`);
  return {
    key,
    slug: meta.slug,
    title: meta.title,
    description: meta.description,
    updated: meta.updated,
    body: raw.replace(/\r\n/g, "\n").slice(match[0].length).trim(),
  };
}

/**
 * Internal links inside guides are written as `route:/spool-guide` or `guide:spool-length`
 * so they work in every language. Returns the target, or null for ordinary links.
 */
export function parseInternalLink(href: string): { kind: "route"; href: string } | { kind: "guide"; key: GuideKey } | null {
  if (href.startsWith("route:")) return { kind: "route", href: href.slice("route:".length) };
  if (href.startsWith("guide:")) {
    const key = href.slice("guide:".length);
    if ((GUIDE_KEYS as readonly string[]).includes(key)) return { kind: "guide", key: key as GuideKey };
  }
  return null;
}
