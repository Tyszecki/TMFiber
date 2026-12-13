import { beforeAll, describe, expect, it } from "vitest";
import { as, createTestDb, type TestDb } from "./harness";

let db: TestDb;
let productId: string;

async function lowest() {
  return as(db, { role: "anon" }, async () => {
    const { rows } = await db.query<{ v: number | null }>("select public.lowest_price_30d($1, 'PLN') as v", [
      productId,
    ]);
    return rows[0].v;
  });
}

async function addHistory(unitNet: number, daysAgo: number) {
  await db.query(
    `insert into public.price_history (product_id, currency, min_qty, unit_net, valid_from)
     values ($1, 'PLN', 1, $2, now() - make_interval(days => $3))`,
    [productId, unitNet, daysAgo],
  );
}

beforeAll(async () => {
  db = await createTestDb({ seeds: ["seed.sql"] });
  const { rows } = await db.query<{ id: string }>(
    "update public.products set status = 'active' where sku = 'SP-25K' returning id",
  );
  productId = rows[0].id;
});

describe("price history and lowest price in 30 days (Omnibus)", () => {
  it("logs inserts and price changes automatically", async () => {
    await db.query("insert into public.product_prices (product_id, currency, min_qty, unit_net) values ($1, 'PLN', 1, 1000)", [
      productId,
    ]);
    await db.query("update public.product_prices set unit_net = 900 where product_id = $1", [productId]);
    await db.query("update public.product_prices set compare_at_net = 1000 where product_id = $1", [productId]);
    const { rows } = await db.query<{ unit_net: number }>(
      "select unit_net from public.price_history where product_id = $1 order by id",
      [productId],
    );
    expect(rows.map((r) => r.unit_net)).toEqual([1000, 900]);
  });

  it("returns the lowest earlier price, excluding the current (discounted) price", async () => {
    // history: 1000 (just now), 900 (current). Lowest before current = 1000.
    expect(await lowest()).toBe(1000);
  });

  it("considers the price valid at the start of the window and changes within it", async () => {
    await db.query("delete from public.price_history where product_id = $1", [productId]);
    await addHistory(1200, 60); // valid at the window start
    await addHistory(950, 20); // inside the window
    await addHistory(1100, 10); // inside the window
    await addHistory(800, 0); // current discounted price
    expect(await lowest()).toBe(950);
  });

  it("ignores prices older than the one valid at the window start", async () => {
    await db.query("delete from public.price_history where product_id = $1", [productId]);
    await addHistory(500, 90); // too old
    await addHistory(1200, 45); // valid at window start
    await addHistory(800, 0);
    expect(await lowest()).toBe(1200);
  });

  it("returns null without earlier prices or for draft products", async () => {
    await db.query("delete from public.price_history where product_id = $1", [productId]);
    await addHistory(800, 0);
    expect(await lowest()).toBeNull();
    await addHistory(1000, 5);
    await db.query("update public.products set status = 'draft' where id = $1", [productId]);
    expect(await lowest()).toBeNull();
  });
});

describe("dev seed", () => {
  it("applies on top of the base seed and activates products with test prices", async () => {
    const dev = await createTestDb({ seeds: ["seed.sql", "seed.dev.sql"] });
    const { rows } = await dev.query<{ n: number }>(
      "select count(*)::int as n from public.product_prices",
    );
    expect(rows[0].n).toBe(14 * 3 * 2);
    const shipping = await dev.query<{ value: { is_test_data: boolean } }>(
      "select value from public.settings where key = 'shipping'",
    );
    expect(shipping.rows[0].value.is_test_data).toBe(true);
  });
});

describe("consume_order_stock", () => {
  it("decreases stock once per order and never below zero", async () => {
    const d = await createTestDb({ seeds: ["seed.sql"] });
    await d.exec("update public.products set stock_qty = 3 where sku in ('SP-25K', 'MOD-SKY')");
    const { rows } = await d.query<{ id: string }>(`insert into public.orders (email, customer_type, billing_address,
      shipping_address, shipping_country, currency, subtotal_net, vat_total, total_gross, vat_scheme, payment_method)
      values ('a@b.c', 'consumer', '{}', '{}', 'PL', 'PLN', 1, 0, 1, 'domestic', 'stripe') returning id`);
    const orderId = rows[0].id;
    await d.query(`insert into public.order_items (order_id, product_id, sku, name_snapshot, qty, unit_net, vat_rate, line_net, line_vat, line_gross)
      select $1, id, sku, sku, case when sku = 'SP-25K' then 2 else 5 end, 1, 23, 1, 0, 1 from public.products where sku in ('SP-25K', 'MOD-SKY')`, [orderId]);
    const call = () =>
      as(d, { role: "service_role" }, async () =>
        (await d.query<{ r: boolean }>("select public.consume_order_stock($1) as r", [orderId])).rows[0].r,
      );
    expect(await call()).toBe(true);
    expect(await call()).toBe(false);
    const stock = await d.query<{ sku: string; stock_qty: number }>(
      "select sku, stock_qty from public.products where sku in ('SP-25K', 'MOD-SKY') order by sku",
    );
    expect(stock.rows).toEqual([
      { sku: "MOD-SKY", stock_qty: 0 },
      { sku: "SP-25K", stock_qty: 1 },
    ]);
    await as(d, { role: "anon" }, async () => {
      await expect(d.query("select public.consume_order_stock($1)", [orderId])).rejects.toThrow(/permission denied/);
    });
  });
});

describe("country prices", () => {
  let other: string;
  beforeAll(async () => {
    const { rows } = await db.query<{ id: string }>(
      "update public.products set status = 'active' where sku = 'SP-10K' returning id",
    );
    other = rows[0].id;
    await db.query(
      "insert into public.product_prices (product_id, currency, country, min_qty, unit_net) values ($1, 'EUR', null, 1, 2500), ($1, 'EUR', 'UA', 1, 2000)",
      [other],
    );
  });

  it("allows one base and one country price per tier, and upserts on the null country", async () => {
    await expect(
      db.query("insert into public.product_prices (product_id, currency, country, min_qty, unit_net) values ($1, 'EUR', null, 1, 1)", [other]),
    ).rejects.toThrow();
    await db.query(
      `insert into public.product_prices (product_id, currency, country, min_qty, unit_net) values ($1, 'EUR', null, 1, 2400)
       on conflict (product_id, currency, country, min_qty) do update set unit_net = excluded.unit_net`,
      [other],
    );
    const { rows } = await db.query<{ country: string | null; unit_net: number }>(
      "select country, unit_net from public.product_prices where product_id = $1 order by country nulls first",
      [other],
    );
    expect(rows).toEqual([
      { country: null, unit_net: 2400 },
      { country: "UA", unit_net: 2000 },
    ]);
  });

  it("logs the country in price history and ignores country prices for the Omnibus price", async () => {
    const { rows } = await db.query<{ country: string | null }>(
      "select country from public.price_history where product_id = $1 order by id",
      [other],
    );
    expect(rows.map((r) => r.country)).toEqual([null, "UA", null]);
    const lowest = await as(db, { role: "anon" }, async () => {
      const { rows: r } = await db.query<{ v: number | null }>("select public.lowest_price_30d($1, 'EUR') as v", [other]);
      return r[0].v;
    });
    expect(lowest).toBe(2500);
  });

  it("rejects malformed country codes", async () => {
    await expect(
      db.query("insert into public.product_prices (product_id, currency, country, min_qty, unit_net) values ($1, 'EUR', 'ua', 5, 1)", [other]),
    ).rejects.toThrow();
  });
});
