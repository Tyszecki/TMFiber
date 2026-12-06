import { beforeAll, describe, expect, it } from "vitest";
import { as, createTestDb, createUser, type TestDb } from "./harness";

let db: TestDb;
let alice: string;
let bob: string;
let admin: string;
let aliceOrderId: string;
let bobOrderId: string;

const count = async (sql: string, params: unknown[] = []) =>
  (await db.query<{ n: number }>(`select count(*)::int as n from (${sql}) s`, params)).rows[0].n;

async function insertOrder(userId: string | null, email: string) {
  const { rows } = await db.query<{ id: string }>(
    `insert into public.orders (user_id, email, customer_type, billing_address, shipping_address,
       shipping_country, currency, subtotal_net, vat_total, total_gross, vat_scheme, payment_method)
     values ($1, $2, 'consumer', '{}', '{}', 'PL', 'PLN', 10000, 2300, 12300, 'domestic', 'stripe')
     returning id`,
    [userId, email],
  );
  const id = rows[0].id;
  await db.query(
    `insert into public.order_items (order_id, sku, name_snapshot, qty, unit_net, vat_rate, line_net, line_vat, line_gross)
     values ($1, 'SP-25K', 'Spool', 1, 10000, 23, 10000, 2300, 12300)`,
    [id],
  );
  return id;
}

beforeAll(async () => {
  db = await createTestDb({ seeds: ["seed.sql"] });
  alice = await createUser(db, "alice@example.com");
  bob = await createUser(db, "bob@example.com");
  admin = await createUser(db, "admin@example.com", true);

  // Two active products with prices, the rest stays draft.
  await db.exec(`update public.products set status = 'active' where sku in ('SP-25K', 'SP-30K')`);
  await db.exec(`insert into public.product_prices (product_id, currency, min_qty, unit_net)
    select id, 'PLN', 1, 100000 from public.products where sku in ('SP-25K', 'SP-30K', 'SP-05K')`);

  aliceOrderId = await insertOrder(alice, "alice@example.com");
  bobOrderId = await insertOrder(bob, "bob@example.com");
  await insertOrder(null, "guest@example.com");
  await db.exec(`insert into public.addresses (user_id, kind, street, postal_code, city, country_code)
    values ('${alice}', 'shipping', 'Street 1', '00-001', 'Warszawa', 'PL'),
           ('${bob}', 'shipping', 'Street 2', '00-002', 'Kraków', 'PL')`);
  await db.exec(`insert into public.stripe_events (id, type) values ('evt_1', 'checkout.session.completed')`);
  await db.exec(`insert into public.audit_log (action) values ('test')`);
  await db.exec(`insert into public.rfq_requests (company_name, contact_name, email, country)
    values ('ACME', 'Jan', 'jan@acme.test', 'DE')`);
});

describe("seed", () => {
  it("creates 14 draft products with translations in all 10 locales", async () => {
    expect(await count("select 1 from public.products")).toBe(14);
    expect(await count("select 1 from public.product_translations")).toBe(140);
    expect(await count("select 1 from public.products where status = 'draft'")).toBe(12);
  });

  it("creates a profile for every new user", async () => {
    const { rows } = await db.query<{ role: string; preferred_locale: string }>(
      "select role, preferred_locale from public.profiles where id = $1",
      [alice],
    );
    expect(rows[0]).toEqual({ role: "customer", preferred_locale: "en" });
  });
});

describe("anonymous visitor", () => {
  const anon = <T>(fn: () => Promise<T>) => as(db, { role: "anon" }, fn);

  it("sees only active products and their translations and prices", async () => {
    await anon(async () => {
      expect(await count("select 1 from public.products")).toBe(2);
      expect(await count("select 1 from public.product_translations")).toBe(20);
      expect(await count("select 1 from public.product_prices")).toBe(2);
    });
  });

  it("cannot read customer data, orders or internal tables", async () => {
    await anon(async () => {
      const tables = ["profiles", "addresses", "orders", "order_items", "order_status_history", "withdrawals",
        "stripe_events", "audit_log", "rfq_requests", "price_history", "supplier_batches", "supplier_batch_items"];
      for (const table of tables) {
        await expect(db.query(`select * from public.${table}`), table).rejects.toThrow(/permission denied/);
      }
    });
  });

  it("reads only public settings", async () => {
    await anon(async () => {
      const { rows } = await db.query<{ key: string }>("select key from public.settings");
      const keys = rows.map((r) => r.key);
      expect(keys).toContain("lead_time_days");
      expect(keys).toContain("company");
      expect(keys).not.toContain("bank_accounts");
      expect(keys).not.toContain("notification_emails");
    });
  });

  it("cannot write anything", async () => {
    await anon(async () => {
      await expect(db.query("update public.products set stock_qty = 99")).rejects.toThrow(/permission denied/);
      await expect(db.query("update public.settings set value = 'true' where key = 'oss_enabled'")).rejects.toThrow(
        /permission denied/,
      );
      await expect(
        db.query(`insert into public.orders (email, customer_type, billing_address, shipping_address, shipping_country,
          currency, subtotal_net, vat_total, total_gross, vat_scheme, payment_method)
          values ('x@x.x', 'consumer', '{}', '{}', 'PL', 'PLN', 1, 0, 1, 'domestic', 'stripe')`),
      ).rejects.toThrow();
      await expect(
        db.query(`insert into public.rfq_requests (company_name, contact_name, email, country) values ('a','b','c','PL')`),
      ).rejects.toThrow();
    });
  });
});

describe("customer", () => {
  const asAlice = <T>(fn: () => Promise<T>) => as(db, { role: "authenticated", userId: alice }, fn);

  it("reads only own profile, addresses, orders, items and history", async () => {
    await asAlice(async () => {
      expect(await count("select 1 from public.profiles")).toBe(1);
      expect(await count("select 1 from public.addresses")).toBe(1);
      expect(await count("select 1 from public.orders")).toBe(1);
      expect(await count("select 1 from public.orders where id = $1", [bobOrderId])).toBe(0);
      expect(await count("select 1 from public.order_items")).toBe(1);
      expect(await count("select 1 from public.order_status_history")).toBe(1);
    });
  });

  it("can edit own contact fields but not role or verification fields", async () => {
    await asAlice(async () => {
      await db.query("update public.profiles set full_name = 'Alice A.' where id = $1", [alice]);
      await expect(db.query("update public.profiles set role = 'admin' where id = $1", [alice])).rejects.toThrow(
        /permission denied/,
      );
      await expect(
        db.query("update public.profiles set vat_id_verified_at = now() where id = $1", [alice]),
      ).rejects.toThrow(/permission denied/);
      // other users' profiles are invisible, so updates affect nothing
      const res = await db.query("update public.profiles set full_name = 'x' where id = $1", [bob]);
      expect(res.affectedRows).toBe(0);
    });
    const { rows } = await db.query<{ full_name: string; role: string }>(
      "select full_name, role from public.profiles where id = $1",
      [alice],
    );
    expect(rows[0]).toEqual({ full_name: "Alice A.", role: "customer" });
  });

  it("manages own addresses only", async () => {
    await asAlice(async () => {
      await db.query(
        `insert into public.addresses (user_id, kind, street, postal_code, city, country_code)
         values ($1, 'billing', 'B 1', '00-001', 'Warszawa', 'PL')`,
        [alice],
      );
      await expect(
        db.query(
          `insert into public.addresses (user_id, kind, street, postal_code, city, country_code)
           values ($1, 'billing', 'B 1', '00-001', 'Warszawa', 'PL')`,
          [bob],
        ),
      ).rejects.toThrow(/row-level security/);
    });
  });

  it("cannot modify orders or change their status", async () => {
    await asAlice(async () => {
      const res = await db.query("update public.orders set total_gross = 1 where id = $1", [aliceOrderId]);
      expect(res.affectedRows).toBe(0);
      await expect(db.query("select public.set_order_status($1, 'shipped')", [aliceOrderId])).rejects.toThrow(
        /not allowed/,
      );
    });
  });

  it("cannot read non-active products or private settings", async () => {
    await asAlice(async () => {
      expect(await count("select 1 from public.products")).toBe(2);
      expect(await count("select 1 from public.settings where key = 'bank_accounts'")).toBe(0);
    });
  });
});

describe("admin", () => {
  const asAdmin = <T>(fn: () => Promise<T>) => as(db, { role: "authenticated", userId: admin }, fn);

  it("reads everything", async () => {
    await asAdmin(async () => {
      expect(await count("select 1 from public.products")).toBe(14);
      expect(await count("select 1 from public.orders")).toBe(3);
      expect(await count("select 1 from public.profiles")).toBe(3);
      expect(await count("select 1 from public.addresses")).toBeGreaterThanOrEqual(2);
      expect(await count("select 1 from public.settings where key = 'bank_accounts'")).toBe(1);
      expect(await count("select 1 from public.audit_log")).toBe(1);
      expect(await count("select 1 from public.rfq_requests")).toBe(1);
    });
  });

  it("edits catalog and changes order status with history", async () => {
    await asAdmin(async () => {
      const res = await db.query("update public.products set stock_qty = 7 where sku = 'SP-05K'");
      expect(res.affectedRows).toBe(1);
      await db.query("select public.set_order_status($1, 'paid', 'Payment received', true)", [aliceOrderId]);
    });
    const { rows } = await db.query<{ from_status: string; to_status: string; note: string; actor_id: string; customer_notified: boolean }>(
      "select from_status, to_status, note, actor_id, customer_notified from public.order_status_history where order_id = $1 order by id",
      [aliceOrderId],
    );
    expect(rows).toHaveLength(2);
    expect(rows[1]).toEqual({
      from_status: "awaiting_payment",
      to_status: "paid",
      note: "Payment received",
      actor_id: admin,
      customer_notified: true,
    });
  });

  it("still cannot read Stripe events (service role only)", async () => {
    await asAdmin(async () => {
      await expect(db.query("select * from public.stripe_events")).rejects.toThrow(/permission denied/);
    });
  });
});

describe("service role", () => {
  it("bypasses RLS for server-side jobs", async () => {
    await as(db, { role: "service_role" }, async () => {
      expect(await count("select 1 from public.stripe_events")).toBe(1);
      expect(await count("select 1 from public.orders")).toBe(3);
      // can create orders (uses the order number sequence and function) and log events
      await db.query(`insert into public.orders (email, customer_type, billing_address, shipping_address,
        shipping_country, currency, subtotal_net, vat_total, total_gross, vat_scheme, payment_method)
        values ('svc@example.com', 'business', '{}', '{}', 'DE', 'EUR', 100, 0, 100, 'eu_reverse_charge', 'stripe')`);
      await db.query("insert into public.stripe_events (id, type) values ('evt_2', 'charge.refunded')");
      await db.query("insert into public.audit_log (action) values ('svc')");
    });
    await db.query("delete from public.orders where email = 'svc@example.com'");
  });
});

describe("storage policies", () => {
  it("anon reads public buckets only; only admins write catalog files", async () => {
    await db.exec(`insert into storage.objects (bucket_id, name) values
      ('product-images', 'a.jpg'), ('invoices', 'inv.pdf'), ('proformas', 'pro.pdf')`);
    await as(db, { role: "anon" }, async () => {
      expect(await count("select 1 from storage.objects")).toBe(1);
    });
    await as(db, { role: "authenticated", userId: alice }, async () => {
      expect(await count("select 1 from storage.objects")).toBe(1);
      await expect(
        db.query("insert into storage.objects (bucket_id, name) values ('product-images', 'b.jpg')"),
      ).rejects.toThrow(/row-level security/);
    });
    await as(db, { role: "authenticated", userId: admin }, async () => {
      expect(await count("select 1 from storage.objects")).toBe(3);
      await db.query("insert into storage.objects (bucket_id, name) values ('product-images', 'c.jpg')");
    });
  });
});

describe("admin writes allowed by grants", () => {
  it("can create supplier batches and update RFQs", async () => {
    await as(db, { role: "authenticated", userId: admin }, async () => {
      await db.query("insert into public.supplier_batches (notes) values ('week 1')");
      const res = await db.query("update public.rfq_requests set status = 'quoted'");
      expect(res.affectedRows).toBe(1);
    });
    await as(db, { role: "authenticated", userId: alice }, async () => {
      await expect(db.query("insert into public.supplier_batches (notes) values ('x')")).rejects.toThrow(
        /row-level security/,
      );
    });
  });
});

describe("order numbers", () => {
  it("are human-readable and sequential", async () => {
    const { rows } = await db.query<{ number: string }>("select number from public.orders order by number");
    const year = new Date().getFullYear();
    expect(rows.map((r) => r.number)).toEqual([
      `ZS-${year}-000001`,
      `ZS-${year}-000002`,
      `ZS-${year}-000003`,
    ]);
  });
});

describe("set_order_status permissions", () => {
  it("allows the service role and rejects anonymous callers", async () => {
    await as(db, { role: "service_role" }, async () => {
      await db.query("select public.set_order_status($1, 'ordered_from_supplier')", [bobOrderId]);
    });
    await as(db, { role: "anon" }, async () => {
      await expect(db.query("select public.set_order_status($1, 'shipped')", [bobOrderId])).rejects.toThrow();
    });
    const { rows } = await db.query<{ status: string }>("select status from public.orders where id = $1", [bobOrderId]);
    expect(rows[0].status).toBe("ordered_from_supplier");
  });
});
