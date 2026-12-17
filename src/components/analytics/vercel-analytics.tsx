"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

const KEEP_PARAMS = /^utm_/;

/** Drops query parameters except utm_* (no order/session ids or e-mails end up in the statistics). */
export function stripQuery(event: BeforeSendEvent): BeforeSendEvent {
  try {
    const url = new URL(event.url);
    for (const key of [...url.searchParams.keys()]) {
      if (!KEEP_PARAMS.test(key)) url.searchParams.delete(key);
    }
    url.hash = "";
    return { ...event, url: url.toString() };
  } catch {
    return event;
  }
}

/**
 * Vercel Web Analytics: cookie-less page views on every language version.
 * Rendered only in builds made on Vercel (the script is served from /_vercel/insights there).
 */
export function VercelAnalytics() {
  return <Analytics beforeSend={stripQuery} />;
}
