import { beforeAll, describe, expect, it } from "vitest";
import { as, createTestDb, createUser, type TestDb } from "./harness";

let db: TestDb;

beforeAll(async () => {
  db = await createTestDb();
});

describe("product_costs (purchase prices)", () => {
  it("is closed to browsers (anon, customers and admins)", async () => {
    const admin = await createUser(db, "costs-admin@example.com", true);
    for (const actor of [{ role: "anon" } as const, { role: "authenticated", userId: admin } as const]) {
      await as(db, actor, async () => {
        await expect(db.query("select * from public.product_costs")).rejects.toThrow(/permission denied/);
      });
    }
  });

  it("keeps exchange rates out of the public settings", async () => {
    await as(db, { role: "anon" }, async () => {
      const { rows } = await db.query("select key from public.settings where key = 'exchange_rates'");
      expect(rows).toHaveLength(0);
    });
  });

  it("is writable by the service role", async () => {
    await as(db, { role: "service_role" }, async () => {
      await db.exec(`insert into public.products (sku, type) values ('COST-TEST', 'spool')`);
      await db.exec(`insert into public.product_costs (product_id, purchase_usd) select id, 31500 from public.products where sku = 'COST-TEST'`);
      const { rows } = await db.query<{ purchase_usd: number }>("select purchase_usd from public.product_costs");
      expect(rows[0].purchase_usd).toBe(31500);
    });
  });
});
