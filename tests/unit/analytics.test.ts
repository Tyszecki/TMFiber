import { describe, expect, it } from "vitest";
import { cleanPath, deviceFromUserAgent, isBot, referrerHost, toAnalyticsRow } from "@/lib/analytics/event";
import { eventsBySlug, fillDays, pctChange, routeKey } from "@/lib/analytics/summary";

const ctx = { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Mobile", country: "PL", visitor: "abc", ownHosts: ["www.tmfiber.pl"] };

describe("analytics beacon", () => {
  it("normalises a page view without query strings or own-site referrers", () => {
    const row = toAnalyticsRow({ kind: "pageview", route: "/product/[slug]", path: "/pl/produkt/szpula-10?email=x@y.pl", locale: "pl", slug: "szpula-10", ref: "https://www.google.com/search?q=x" }, ctx);
    expect(row).toMatchObject({ path: "/pl/produkt/szpula-10", product_slug: "szpula-10", referrer_host: "google.com", device: "mobile", country: "PL", name: null });
    expect(referrerHost("https://tmfiber.pl/pl", ["www.tmfiber.pl"])).toBeNull();
    expect(cleanPath("/a#b")).toBe("/a");
  });

  it("ignores admin pages, unknown events and empty clicks", () => {
    expect(toAnalyticsRow({ kind: "pageview", route: "/admin/orders", path: "/pl/admin/orders" }, ctx)).toBeNull();
    expect(toAnalyticsRow({ kind: "event", name: "hack", route: "/", path: "/" }, ctx)).toBeNull();
    expect(toAnalyticsRow({ kind: "click", route: "/", path: "/" }, ctx)).toBeNull();
    expect(toAnalyticsRow({ kind: "event", name: "rfq_submit", route: "/wholesale", path: "/pl/hurt" }, ctx)?.name).toBe("rfq_submit");
  });

  it("recognises bots and devices", () => {
    expect(isBot("Googlebot/2.1")).toBe(true);
    expect(isBot("")).toBe(true);
    expect(isBot("Mozilla/5.0 (Windows NT 10.0) Chrome/130")).toBe(false);
    expect(deviceFromUserAgent("Mozilla/5.0 (iPad; CPU OS 17_0)")).toBe("tablet");
    expect(deviceFromUserAgent("Mozilla/5.0 (Windows NT 10.0)")).toBe("desktop");
  });
});

describe("analytics summary helpers", () => {
  it("maps routes to message keys", () => {
    expect(routeKey("/")).toBe("home");
    expect(routeKey("/product/[slug]")).toBe("product");
    expect(routeKey("/account/orders/[number]")).toBe("account_orders");
    expect(routeKey("/shipping-and-payment")).toBe("shipping_and_payment");
  });

  it("fills missing days with zeros and compares periods", () => {
    expect(fillDays([{ day: "2026-12-02", pageviews: 5, visitors: 2 }], "2026-12-01", "2026-12-03")).toEqual([
      { day: "2026-12-01", pageviews: 0, visitors: 0 },
      { day: "2026-12-02", pageviews: 5, visitors: 2 },
      { day: "2026-12-03", pageviews: 0, visitors: 0 },
    ]);
    expect(pctChange(15, 10)).toBe(50);
    expect(pctChange(5, 0)).toBeNull();
    expect(eventsBySlug([{ slug: "a", name: "quote_click", n: 2 }, { slug: "a", name: "add_to_cart", n: 1 }], "quote_click").get("a")).toBe(2);
  });
});
