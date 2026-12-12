/**
 * Cookie-less site statistics: validation and normalisation of a tracking beacon (pure, tested).
 * No cookies or local storage are used and no IP address is stored.
 */
import { z } from "zod";

export const EVENT_NAMES = ["add_to_cart", "buy_now", "quote_click", "rfq_submit", "contact_click"] as const;
export type EventName = (typeof EVENT_NAMES)[number];

const text = (max: number) => z.string().trim().max(max);

export const beaconSchema = z.object({
  kind: z.enum(["pageview", "click", "event"]),
  name: text(200).optional(),
  route: text(200).regex(/^\//),
  path: text(300).regex(/^\//),
  locale: text(5).optional(),
  slug: text(120).regex(/^[a-z0-9-]+$/).optional(),
  ref: text(500).optional(),
  utm_source: text(80).optional(),
  utm_medium: text(80).optional(),
  utm_campaign: text(80).optional(),
});

export type Beacon = z.infer<typeof beaconSchema>;

export type AnalyticsRow = {
  kind: "pageview" | "click" | "event";
  name: string | null;
  route: string;
  path: string;
  locale: string | null;
  product_slug: string | null;
  referrer_host: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  country: string | null;
  device: "mobile" | "tablet" | "desktop";
  visitor: string;
};

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pingdom|monitor|curl|wget|python|axios|node-fetch|go-http/i;

export function isBot(userAgent: string): boolean {
  return !userAgent || BOT.test(userAgent);
}

export function deviceFromUserAgent(ua: string): AnalyticsRow["device"] {
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return "tablet";
  if (/Mobi|iPhone|iPod|Android|Opera Mini|IEMobile/i.test(ua)) return "mobile";
  return "desktop";
}

/** Host of an external referrer ("google.com"), or null for direct visits and the shop's own pages. */
export function referrerHost(ref: string | undefined, ownHosts: string[]): string | null {
  if (!ref) return null;
  try {
    const host = new URL(ref).hostname.toLowerCase().replace(/^www\./, "");
    if (!host || ownHosts.some((h) => h.replace(/^www\./, "") === host)) return null;
    return host.slice(0, 120);
  } catch {
    return null;
  }
}

/** Strips query strings and fragments, so no personal data from URLs is stored. */
export function cleanPath(path: string): string {
  return path.split(/[?#]/)[0].slice(0, 300) || "/";
}

/** Builds the stored row, or null when the beacon must be ignored (admin pages, unknown event). */
export function toAnalyticsRow(
  beacon: Beacon,
  ctx: { userAgent: string; country: string | null; visitor: string; ownHosts: string[] },
): AnalyticsRow | null {
  if (beacon.route.startsWith("/admin") || beacon.path.includes("/admin")) return null;
  if (beacon.kind === "event" && !(EVENT_NAMES as readonly string[]).includes(beacon.name ?? "")) return null;
  if (beacon.kind === "click" && !beacon.name) return null;
  const country = ctx.country && /^[A-Z]{2}$/.test(ctx.country) ? ctx.country : null;
  return {
    kind: beacon.kind,
    name: beacon.kind === "pageview" ? null : cleanPath(beacon.name ?? "").slice(0, 200),
    route: beacon.route,
    path: cleanPath(beacon.path),
    locale: beacon.locale || null,
    product_slug: beacon.slug ?? null,
    referrer_host: beacon.kind === "pageview" ? referrerHost(beacon.ref, ctx.ownHosts) : null,
    utm_source: beacon.utm_source || null,
    utm_medium: beacon.utm_medium || null,
    utm_campaign: beacon.utm_campaign || null,
    country,
    device: deviceFromUserAgent(ctx.userAgent),
    visitor: ctx.visitor,
  };
}
