import { beforeAll, describe, expect, it } from "vitest";
import { as, createTestDb, createUser, type TestDb } from "./harness";

let db: TestDb;

beforeAll(async () => {
  db = await createTestDb();
});

describe("analytics_events", () => {
  it("is closed to browsers (anon and logged-in users, also admins)", async () => {
    const admin = await createUser(db, "stats-admin@example.com", true);
    for (const actor of [{ role: "anon" } as const, { role: "authenticated", userId: admin } as const]) {
      await as(db, actor, async () => {
        await expect(db.query("select * from public.analytics_events")).rejects.toThrow(/permission denied/);
        await expect(db.query("insert into public.analytics_events (kind, route, path, visitor) values ('pageview', '/', '/', 'x')")).rejects.toThrow(/permission denied/);
        await expect(db.query("select public.analytics_summary(now() - interval '1 day', now())")).rejects.toThrow(/permission denied/);
      });
    }
  });

  it("summarises page views, products, sources and events for the service role", async () => {
    await as(db, { role: "service_role" }, async () => {
      await db.exec(`
        insert into public.analytics_events (kind, name, route, path, locale, product_slug, referrer_host, country, device, visitor) values
          ('pageview', null, '/', '/pl', 'pl', null, 'google.com', 'PL', 'desktop', 'v1'),
          ('pageview', null, '/product/[slug]', '/pl/produkt/a', 'pl', 'a', null, 'PL', 'desktop', 'v1'),
          ('pageview', null, '/product/[slug]', '/en/product/a', 'en', 'a', null, 'UA', 'mobile', 'v2'),
          ('event', 'quote_click', '/product/[slug]', '/en/product/a', 'en', 'a', null, 'UA', 'mobile', 'v2'),
          ('click', '/pl/hurt', '/', '/pl', 'pl', null, null, 'PL', 'desktop', 'v1');
      `);
      const { rows } = await db.query<{ s: Record<string, unknown> }>("select public.analytics_summary(now() - interval '1 day', now() + interval '1 minute') as s");
      const s = rows[0].s as {
        totals: Record<string, number>;
        products: { slug: string; views: number }[];
        referrers: { host: string; visitors: number }[];
        events: { name: string; n: number }[];
        product_events: { slug: string; name: string; n: number }[];
        daily: unknown[];
      };
      expect(s.totals).toMatchObject({ pageviews: 3, visitors: 2, product_views: 2, clicks: 1 });
      expect(s.products).toEqual([{ slug: "a", views: 2, visitors: 2 }]);
      expect(s.referrers).toContainEqual({ host: "google.com", visitors: 1 });
      expect(s.events).toEqual([{ name: "quote_click", n: 1, visitors: 1 }]);
      expect(s.product_events).toEqual([{ slug: "a", name: "quote_click", n: 1 }]);
      expect(s.daily).toHaveLength(1);
      await db.query("select public.analytics_prune()");
    });
  });
});

describe("keep_one_admin", () => {
  it("never lets the last admin lose the role", async () => {
    const fresh = await createTestDb();
    const a = await createUser(fresh, "a@example.com", true);
    const b = await createUser(fresh, "b@example.com", true);
    await fresh.query("update public.profiles set role = 'customer' where id = $1", [b]);
    await expect(fresh.query("update public.profiles set role = 'customer' where id = $1", [a])).rejects.toThrow(/last admin/);
    // other profile updates still work
    await fresh.query("update public.profiles set full_name = 'Admin' where id = $1", [a]);
  });
});
