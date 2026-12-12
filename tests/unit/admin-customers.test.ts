import { describe, expect, it } from "vitest";
import {
  buildCustomers,
  customerFilterQuery,
  customersCsvRows,
  filterCustomers,
  parseCustomerFilters,
  sortCustomers,
  type OrderIn,
  type ProfileIn,
  type RfqIn,
} from "@/lib/admin/customers";

const profile = (p: Partial<ProfileIn> & { id: string; email: string }): ProfileIn => ({
  full_name: null, phone: null, company_name: null, vat_id: null, customer_type: "consumer", role: "customer", created_at: "2026-12-01T10:00:00Z", ...p,
});
const order = (o: Partial<OrderIn> & { id: string; email: string }): OrderIn => ({
  user_id: null, phone: null, company_name: null, customer_type: "consumer", shipping_country: "PL", payment_status: "paid", currency: "PLN",
  total_gross: 10000, amount_refunded: 0, created_at: "2026-12-05T10:00:00Z", items: [{ sku: "SP-10K", qty: 1 }], ...o,
});
const rfq = (r: Partial<RfqIn> & { id: string; email: string }): RfqIn => ({
  company_name: "Firma", contact_name: "Jan", phone: null, country: "UA", vat_id: null, status: "new", created_at: "2026-12-08T10:00:00Z", items: [{ sku: "MOD-SKY", qty: 20 }], ...r,
});

const data = () =>
  buildCustomers(
    [profile({ id: "u1", email: "Anna@Example.com", full_name: "Anna Nowak" }), profile({ id: "u2", email: "boss@tmfiber.pl", role: "admin", created_at: "2026-11-01T00:00:00Z" })],
    [
      order({ id: "o1", email: "anna@example.com", user_id: "u1", total_gross: 250000, items: [{ sku: "SP-25K", qty: 2 }] }),
      order({ id: "o2", email: "anna@example.com", user_id: "u1", payment_status: "pending", total_gross: 99999, created_at: "2026-12-06T00:00:00Z" }),
      order({ id: "o3", email: "guest@firma.de", currency: "EUR", total_gross: 50000, amount_refunded: 10000, shipping_country: "DE", customer_type: "business", company_name: "GmbH" }),
    ],
    [rfq({ id: "r1", email: "ANNA@example.com", items: [{ sku: "MOD-GND", qty: 5 }] }), rfq({ id: "r2", email: "kyiv@drones.ua", phone: "+380 44 123 4567", status: "lost" })],
  );

describe("customer list", () => {
  it("merges accounts, orders and enquiries by e-mail (case-insensitive)", () => {
    const rows = data();
    expect(rows).toHaveLength(4);
    const anna = rows.find((r) => r.key === "anna@example.com")!;
    expect(anna).toMatchObject({ profileId: "u1", ordersCount: 2, paidOrdersCount: 1, rfqCount: 1, openRfqCount: 1, bought: ["SP-25K"], asked: ["MOD-GND"] });
    expect(anna.spent).toEqual({ PLN: 250000, EUR: 0 });
    expect(anna.lastActivityAt).toBe("2026-12-08T10:00:00Z");
    const guest = rows.find((r) => r.key === "guest@firma.de")!;
    expect(guest).toMatchObject({ profileId: null, company: "GmbH", country: "DE", customerType: "business" });
    expect(guest.spent.EUR).toBe(40000); // refunds are subtracted
    expect(rows.find((r) => r.key === "kyiv@drones.ua")).toMatchObject({ customerType: "business", country: "UA", openRfqCount: 0 });
  });

  const run = (q: Record<string, string>) => filterCustomers(data(), parseCustomerFilters(q)).map((r) => r.key).sort();

  it("filters by text, phone digits, product, amount, source, role, country and dates", () => {
    expect(run({ q: "nowak" })).toEqual(["anna@example.com"]);
    expect(run({ q: "1234567" })).toEqual(["kyiv@drones.ua"]);
    expect(run({ product: "SP-25K" })).toEqual(["anna@example.com"]);
    expect(run({ product: "MOD-SKY", scope: "bought" })).toEqual([]);
    expect(run({ product: "MOD-SKY", scope: "asked" })).toEqual(["kyiv@drones.ua"]);
    expect(run({ min: "1000" })).toEqual(["anna@example.com"]);
    expect(run({ min: "100", currency: "EUR" })).toEqual(["guest@firma.de"]);
    expect(run({ max: "0" })).toEqual(["boss@tmfiber.pl", "guest@firma.de", "kyiv@drones.ua"]);
    expect(run({ source: "guest" })).toEqual(["guest@firma.de"]);
    expect(run({ source: "rfq" })).toEqual(["anna@example.com", "kyiv@drones.ua"]);
    expect(run({ source: "none" })).toEqual(["boss@tmfiber.pl"]);
    expect(run({ admins: "1" })).toEqual(["boss@tmfiber.pl"]);
    expect(run({ country: "de" })).toEqual(["guest@firma.de"]);
    expect(run({ dateField: "signup", to: "2026-11-30" })).toEqual(["boss@tmfiber.pl"]);
    expect(run({ dateField: "order", from: "2026-12-06", to: "2026-12-06" })).toEqual(["anna@example.com"]);
    expect(run({ type: "business" })).toEqual(["guest@firma.de", "kyiv@drones.ua"]);
  });

  it("ignores invalid filter values", () => {
    const f = parseCustomerFilters({ min: "abc", from: "2026-13-45x", sort: "drop table", currency: "USD", page: "-3" });
    expect(f).toMatchObject({ minSpent: undefined, from: undefined, sort: "activity", currency: "PLN", page: 1 });
  });

  it("sorts by amount spent and keeps filters in links", () => {
    const f = parseCustomerFilters({ sort: "spent", dir: "desc", min: "12.5" });
    expect(sortCustomers(data(), f)[0].key).toBe("anna@example.com");
    expect(customerFilterQuery(f)).toMatchObject({ sort: "spent", min: "12.5", dir: undefined });
  });

  it("exports a CSV row per customer", () => {
    const rows = customersCsvRows(data());
    expect(rows).toHaveLength(5);
    expect(rows[0][0]).toBe("E-mail");
  });
});
