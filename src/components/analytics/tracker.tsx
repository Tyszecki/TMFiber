"use client";

import { useLocale } from "next-intl";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { usePathname } from "@/i18n/navigation";
import type { EventName } from "@/lib/analytics/event";

let currentSlug: string | undefined;
let currentRoute = "/";
let lastPageview = { key: "", at: 0 };

function optedOut() {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.globalPrivacyControl === true || nav.doNotTrack === "1";
}

function send(payload: Record<string, string | undefined>) {
  if (typeof window === "undefined" || optedOut()) return;
  const body = JSON.stringify({ route: currentRoute, path: window.location.pathname, locale: document.documentElement.lang, slug: currentSlug, ...payload });
  try {
    if (!navigator.sendBeacon?.("/api/t", new Blob([body], { type: "application/json" }))) {
      void fetch("/api/t", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } });
    }
  } catch {
    // statistics must never break the shop
  }
}

/** Records a shop event (add to cart, enquiry sent, ...) for the admin statistics. */
export function track(name: EventName) {
  send({ kind: "event", name });
  // Also to Google Analytics, but only when the visitor accepted statistics cookies (gtag is defined then).
  try {
    window.gtag?.("event", name);
  } catch {
    // statistics must never break the shop
  }
}

/**
 * Cookie-less page-view and click statistics for the admin panel. Respects Do Not Track /
 * Global Privacy Control. Clicks are recorded for links and for elements with `data-track`.
 */
export function Tracker() {
  const route = usePathname() as string;
  const params = useParams<{ slug?: string }>();
  const locale = useLocale();

  useEffect(() => {
    currentRoute = route;
    currentSlug = route === "/product/[slug]" && typeof params.slug === "string" ? params.slug : undefined;
    // React may run this effect twice for one navigation (development): count it once.
    const key = window.location.pathname;
    if (lastPageview.key === key && Date.now() - lastPageview.at < 1500) return;
    lastPageview = { key, at: Date.now() };
    const sp = new URLSearchParams(window.location.search);
    send({
      kind: "pageview",
      locale,
      ref: document.referrer || undefined,
      utm_source: sp.get("utm_source") ?? undefined,
      utm_medium: sp.get("utm_medium") ?? undefined,
      utm_campaign: sp.get("utm_campaign") ?? undefined,
    });
  }, [route, params.slug, locale]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("[data-track], a[href]");
      if (!el) return;
      const label = (el as HTMLElement).dataset.track;
      if (label) return send({ kind: "click", name: label });
      const href = el.getAttribute("href") ?? "";
      if (href.startsWith("#")) return;
      try {
        const url = new URL(href, window.location.href);
        const name = url.origin === window.location.origin ? url.pathname : `${url.protocol === "mailto:" || url.protocol === "tel:" ? url.protocol : url.hostname}`;
        send({ kind: "click", name });
      } catch {
        // ignore malformed links
      }
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
