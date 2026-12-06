import { beforeAll, describe, expect, it } from "vitest";
import { as, createTestDb, createUser, type TestDb } from "./harness";

let db: TestDb;

beforeAll(async () => {
  db = await createTestDb();
});

describe("hit_rate_limit", () => {
  it("allows up to the limit within the window, then blocks", async () => {
    const hit = () =>
      as(db, { role: "service_role" }, async () =>
        (await db.query<{ ok: boolean }>("select public.hit_rate_limit('login:abc', 3, 600) as ok")).rows[0].ok,
      );
    expect([await hit(), await hit(), await hit(), await hit()]).toEqual([true, true, true, false]);
    // window elapsed → counter resets
    await db.exec("update public.rate_limits set window_start = now() - interval '11 minutes' where key = 'login:abc'");
    expect(await hit()).toBe(true);
  });

  it("is not callable by browsers", async () => {
    await as(db, { role: "anon" }, async () => {
      await expect(db.query("select public.hit_rate_limit('x', 1, 1)")).rejects.toThrow(/permission denied/);
    });
  });
});

describe("carts", () => {
  it("each user sees and writes only their own cart", async () => {
    const a = await createUser(db, "cart-a@example.com");
    const b = await createUser(db, "cart-b@example.com");
    await as(db, { role: "authenticated", userId: a }, async () => {
      await db.query("insert into public.carts (user_id, lines) values ($1, $2)", [a, JSON.stringify([{ productId: "p", qty: 1 }])]);
      await expect(db.query("insert into public.carts (user_id) values ($1)", [b])).rejects.toThrow(/row-level security/);
    });
    await as(db, { role: "authenticated", userId: b }, async () => {
      expect((await db.query("select * from public.carts")).rows).toHaveLength(0);
    });
  });
});

describe("claim_guest_orders", () => {
  async function guestOrder(email: string) {
    await db.query(
      `insert into public.orders (email, customer_type, billing_address, shipping_address, shipping_country,
        currency, subtotal_net, vat_total, total_gross, vat_scheme, payment_method)
       values ($1, 'consumer', '{}', '{}', 'PL', 'PLN', 1, 0, 1, 'domestic', 'stripe')`,
      [email],
    );
  }

  it("attaches guest orders only after the e-mail is confirmed", async () => {
    await guestOrder("Guest@Example.com");
    await guestOrder("other@example.com");
    const user = await createUser(db, "guest@example.com");
    const claim = () =>
      as(db, { role: "authenticated", userId: user }, async () =>
        (await db.query<{ n: number }>("select public.claim_guest_orders() as n")).rows[0].n,
      );
    expect(await claim()).toBe(0);
    await db.query("update auth.users set email_confirmed_at = now() where id = $1", [user]);
    expect(await claim()).toBe(1);
    expect(await claim()).toBe(0);
    const { rows } = await db.query<{ email: string }>("select email from public.orders where user_id = $1", [user]);
    expect(rows).toEqual([{ email: "Guest@Example.com" }]);
  });
});
