/** Shapes and helpers for the admin statistics page (pure, tested). */

export type Summary = {
  totals: { pageviews: number; visitors: number; product_views: number; clicks: number };
  daily: { day: string; pageviews: number; visitors: number }[];
  routes: { route: string; pageviews: number; visitors: number }[];
  products: { slug: string; views: number; visitors: number }[];
  product_events: { slug: string; name: string; n: number }[];
  referrers: { host: string; visitors: number }[];
  campaigns: { source: string; medium: string; campaign: string; visitors: number }[];
  countries: { country: string; visitors: number }[];
  devices: { device: string; visitors: number }[];
  locales: { locale: string; visitors: number }[];
  clicks: { name: string; n: number; visitors: number }[];
  events: { name: string; n: number; visitors: number }[];
};

export const EMPTY_SUMMARY: Summary = {
  totals: { pageviews: 0, visitors: 0, product_views: 0, clicks: 0 },
  daily: [],
  routes: [],
  products: [],
  product_events: [],
  referrers: [],
  campaigns: [],
  countries: [],
  devices: [],
  locales: [],
  clicks: [],
  events: [],
};

export const PERIODS = [7, 30, 90, 365] as const;
export type Period = (typeof PERIODS)[number];

/** Message key for an internal route: "/product/[slug]" → "product", "/" → "home". */
export function routeKey(route: string): string {
  if (route === "/") return "home";
  return route.slice(1).replace(/\/\[[^\]]+\]/g, "").replace(/[/-]/g, "_");
}

/** One entry per calendar day from `from` to `to` (inclusive, YYYY-MM-DD), missing days as zero. */
export function fillDays(daily: Summary["daily"], from: string, to: string): Summary["daily"] {
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const out: Summary["daily"] = [];
  const d = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (d <= end && out.length < 400) {
    const day = d.toISOString().slice(0, 10);
    const hit = byDay.get(day);
    out.push({ day, pageviews: Number(hit?.pageviews ?? 0), visitors: Number(hit?.visitors ?? 0) });
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

/** Percentage change vs. the previous period, or null when there is nothing to compare with. */
export function pctChange(current: number, previous: number): number | null {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** Count of an event per product slug, e.g. how often "Request a quote" was clicked on each product page. */
export function eventsBySlug(events: Summary["product_events"], name: string): Map<string, number> {
  const map = new Map<string, number>();
  for (const e of events) if (e.name === name) map.set(e.slug, (map.get(e.slug) ?? 0) + Number(e.n));
  return map;
}

/** Calendar day (YYYY-MM-DD) in Europe/Warsaw. */
export function warsawDay(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}
