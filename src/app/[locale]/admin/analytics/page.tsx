import { connection } from "next/server";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { BarList, TrafficChart } from "@/components/admin/charts";
import { Link } from "@/i18n/navigation";
import { adminT } from "@/lib/admin/i18n";
import { eventsBySlug, fillDays, pctChange, PERIODS, routeKey, warsawDay, type Period } from "@/lib/analytics/summary";
import { loadAnalytics } from "@/lib/analytics/summary.server";

export default async function AdminAnalytics({ searchParams }: PageProps<"/[locale]/admin/analytics">) {
  await connection(); // admin data is read at request time only (never during the build)
  const raw = Number((await searchParams).days);
  const days: Period = (PERIODS as readonly number[]).includes(raw) ? (raw as Period) : 30;
  const [t, a] = await Promise.all([adminT(), loadAnalytics(days)]);
  const cur = a.current;
  const prev = a.previous;
  const series = fillDays(cur.daily, warsawDay(a.from), warsawDay(a.to));
  const event = (s: typeof cur, name: string) => Number(s.events.find((e) => e.name === name)?.n ?? 0);
  const quoteBySlug = eventsBySlug(cur.product_events, "quote_click");
  const cartBySlug = eventsBySlug(cur.product_events, "add_to_cart");
  const routeLabel = (route: string) => {
    const key = `analytics.route.${routeKey(route)}`;
    return t.has(key as never) ? t(key as never) : route;
  };

  const kpis = [
    { key: "visitors", value: Number(cur.totals.visitors), prev: Number(prev.totals.visitors) },
    { key: "pageviews", value: Number(cur.totals.pageviews), prev: Number(prev.totals.pageviews) },
    { key: "productViews", value: Number(cur.totals.product_views), prev: Number(prev.totals.product_views) },
    { key: "quoteClicks", value: event(cur, "quote_click"), prev: event(prev, "quote_click") },
    { key: "rfqSent", value: a.rfqCount, prev: a.prevRfqCount },
    { key: "addToCart", value: event(cur, "add_to_cart"), prev: event(prev, "add_to_cart") },
  ] as const;

  const productRows = cur.products.map((p) => {
    const product = a.bySlug.get(p.slug);
    return { slug: p.slug, sku: product?.sku ?? p.slug, name: product?.name ?? p.slug, views: Number(p.views), visitors: Number(p.visitors), quote: quoteBySlug.get(p.slug) ?? 0, cart: cartBySlug.get(p.slug) ?? 0 };
  });
  // The same product viewed in several languages has several slugs: merge by SKU.
  const products = [...productRows.reduce((m, r) => {
    const cur = m.get(r.sku);
    m.set(r.sku, cur ? { ...cur, views: cur.views + r.views, visitors: cur.visitors + r.visitors, quote: cur.quote + r.quote, cart: cur.cart + r.cart } : r);
    return m;
  }, new Map<string, (typeof productRows)[number]>()).values()].sort((x, y) => y.views - x.views);
  const visitors = Math.max(1, Number(cur.totals.visitors));

  return (
    <>
      <AdminPageTitle title={t("analytics.title")}>
        <nav aria-label={t("analytics.period")} className="flex gap-1 text-sm">
          {PERIODS.map((p) => (
            <Link
              key={p}
              href={{ pathname: "/admin/analytics", query: p === 30 ? {} : { days: String(p) } }}
              aria-current={p === days ? "page" : undefined}
              className={`rounded border px-3 py-1.5 ${p === days ? "border-sand-400 text-sand-400" : "border-graphite-700 hover:border-bone-300"}`}
            >
              {t("analytics.days", { days: p })}
            </Link>
          ))}
        </nav>
      </AdminPageTitle>

      {!a.ready ? (
        <Card className="mb-6"><p className="text-sm text-warning-text">{t("analytics.notReady")}</p></Card>
      ) : null}
      <p className="mb-6 max-w-3xl text-sm text-bone-300">{t("analytics.intro")}</p>

      <dl className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => {
          const change = pctChange(k.value, k.prev);
          return (
            <div key={k.key} className="rounded border border-graphite-700 bg-graphite-800 p-4">
              <dt className="text-sm text-bone-300">{t(`analytics.kpi.${k.key}`)}</dt>
              <dd className="mt-1 font-mono text-3xl">{k.value}</dd>
              <dd className="mt-1 text-xs text-bone-300">
                {change === null ? t("analytics.noCompare") : t("analytics.change", { change: `${change > 0 ? "+" : ""}${change}` })}
              </dd>
            </div>
          );
        })}
      </dl>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={t("analytics.traffic")} className="xl:col-span-2">
          <TrafficChart data={series} labels={{ pageviews: t("analytics.kpi.pageviews"), visitors: t("analytics.kpi.visitors"), title: t("analytics.traffic") }} />
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-bone-300">{t("analytics.showTable")}</summary>
            <table className="mt-2 w-full max-w-md">
              <thead><tr className="text-left text-bone-300"><th className="font-normal">{t("analytics.day")}</th><th className="text-right font-normal">{t("analytics.kpi.pageviews")}</th><th className="text-right font-normal">{t("analytics.kpi.visitors")}</th></tr></thead>
              <tbody>{series.map((d) => <tr key={d.day} className="border-t border-graphite-700"><td className="py-1 font-mono">{d.day}</td><td className="text-right font-mono">{d.pageviews}</td><td className="text-right font-mono">{d.visitors}</td></tr>)}</tbody>
            </table>
          </details>
        </Card>

        <Card title={t("analytics.products")} className="xl:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="border-b border-graphite-700 text-left text-bone-300">
                  <th className="py-2 pr-3 font-normal">{t("common.product")}</th>
                  <th className="py-2 pr-3 text-right font-normal">{t("analytics.views")}</th>
                  <th className="py-2 pr-3 text-right font-normal">{t("analytics.kpi.visitors")}</th>
                  <th className="py-2 pr-3 text-right font-normal">{t("analytics.kpi.quoteClicks")}</th>
                  <th className="py-2 pr-3 text-right font-normal">{t("analytics.kpi.addToCart")}</th>
                  <th className="py-2 pr-3 text-right font-normal">{t("analytics.rfqItems")}</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.sku} className="border-b border-graphite-700">
                    <td className="py-2 pr-3"><span className="font-mono text-xs text-bone-300">{p.sku}</span> {p.name}</td>
                    <td className="py-2 pr-3 text-right font-mono">{p.views}</td>
                    <td className="py-2 pr-3 text-right font-mono">{p.visitors}</td>
                    <td className="py-2 pr-3 text-right font-mono">{p.quote}</td>
                    <td className="py-2 pr-3 text-right font-mono">{p.cart}</td>
                    <td className="py-2 pr-3 text-right font-mono">{a.rfqBySku.find((r) => r.sku === p.sku)?.requests ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!products.length ? <p className="py-3 text-sm text-bone-300">{t("analytics.noData")}</p> : null}
          </div>
        </Card>

        <Card title={t("analytics.rfqProducts")}>
          <BarList
            rows={a.rfqBySku.slice(0, 15).map((r) => ({ key: r.sku, label: <span className="font-mono">{r.sku}</span>, value: r.requests, note: t("analytics.pieces", { qty: r.qty }) }))}
            empty={t("analytics.noData")}
            valueLabel={t("analytics.requests")}
          />
        </Card>

        <Card title={t("analytics.funnel")}>
          <BarList
            rows={[
              { key: "v", label: t("analytics.kpi.visitors"), value: Number(cur.totals.visitors) },
              { key: "p", label: t("analytics.funnelProduct"), value: Number(cur.routes.find((r) => r.route === "/product/[slug]")?.visitors ?? 0) },
              { key: "q", label: t("analytics.kpi.quoteClicks"), value: Number(cur.events.find((e) => e.name === "quote_click")?.visitors ?? 0) },
              { key: "s", label: t("analytics.kpi.rfqSent"), value: Number(cur.events.find((e) => e.name === "rfq_submit")?.visitors ?? 0) },
            ]}
            empty={t("analytics.noData")}
            valueLabel={t("analytics.kpi.visitors")}
          />
          <p className="mt-3 text-xs text-bone-300">{t("analytics.conversion", { pct: ((Number(cur.events.find((e) => e.name === "rfq_submit")?.visitors ?? 0) / visitors) * 100).toFixed(1) })}</p>
        </Card>

        <Card title={t("analytics.pages")}>
          <BarList rows={cur.routes.slice(0, 15).map((r) => ({ key: r.route, label: routeLabel(r.route), value: Number(r.pageviews), note: t("analytics.visitorsShort", { n: Number(r.visitors) }) }))} empty={t("analytics.noData")} valueLabel={t("analytics.views")} />
        </Card>

        <Card title={t("analytics.clicks")}>
          <BarList rows={cur.clicks.slice(0, 15).map((c) => ({ key: c.name, label: <span className="font-mono text-xs">{c.name}</span>, value: Number(c.n) }))} empty={t("analytics.noData")} valueLabel={t("analytics.clicksUnit")} />
        </Card>

        <Card title={t("analytics.sources")}>
          <BarList rows={cur.referrers.slice(0, 12).map((r) => ({ key: r.host || "direct", label: r.host || t("analytics.direct"), value: Number(r.visitors) }))} empty={t("analytics.noData")} valueLabel={t("analytics.kpi.visitors")} />
          {cur.campaigns.length ? (
            <>
              <h3 className="mt-5 mb-2 text-sm text-bone-300">{t("analytics.campaigns")}</h3>
              <BarList rows={cur.campaigns.map((c) => ({ key: `${c.source}|${c.medium}|${c.campaign}`, label: [c.source, c.medium, c.campaign].filter(Boolean).join(" / "), value: Number(c.visitors) }))} empty="" valueLabel={t("analytics.kpi.visitors")} />
            </>
          ) : null}
        </Card>

        <Card title={t("analytics.countries")}>
          <BarList rows={cur.countries.slice(0, 12).map((c) => ({ key: c.country || "?", label: <span className="font-mono">{c.country || "?"}</span>, value: Number(c.visitors) }))} empty={t("analytics.noData")} valueLabel={t("analytics.kpi.visitors")} />
        </Card>

        <Card title={t("analytics.devices")}>
          <BarList rows={cur.devices.map((d) => ({ key: d.device, label: t(`analytics.device.${d.device as "mobile"}`), value: Number(d.visitors) }))} empty={t("analytics.noData")} valueLabel={t("analytics.kpi.visitors")} />
        </Card>

        <Card title={t("analytics.languages")}>
          <BarList rows={cur.locales.map((l) => ({ key: l.locale || "?", label: <span className="uppercase">{l.locale || "?"}</span>, value: Number(l.visitors) }))} empty={t("analytics.noData")} valueLabel={t("analytics.kpi.visitors")} />
        </Card>
      </div>
    </>
  );
}
