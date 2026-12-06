import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { expect, type APIRequestContext, type Page } from "@playwright/test";
import Stripe from "stripe";
import type { Database } from "../../src/lib/supabase/database.types";

export const OUTBOX = ".e2e/outbox";

export function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for e2e tests");
  return createClient<Database>(url, key, { auth: { persistSession: false } });
}

export const uniqueEmail = (tag: string) => `e2e+${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@example.com`;

/** First active product with PLN and EUR prices (test catalogue from seed.dev.sql). */
export async function testProduct() {
  const { data, error } = await db()
    .from("products")
    .select("id, sku, stock_qty, product_prices(currency), product_translations(locale, slug)")
    .eq("status", "active")
    .order("sort_order");
  if (error) throw error;
  const p = data.find((r) => new Set(r.product_prices.map((x) => x.currency)).size === 2);
  if (!p) throw new Error("No active product with PLN and EUR prices – run supabase/seed.dev.sql on the test project");
  return { id: p.id, sku: p.sku, stock: p.stock_qty, slugPl: p.product_translations.find((t) => t.locale === "pl")?.slug ?? "" };
}

/** Puts items into the guest cart (localStorage) before the first page script runs. */
export async function setCart(page: Page, lines: { productId: string; qty: number }[]) {
  await page.addInitScript((value) => window.localStorage.setItem("cart:v1", value), JSON.stringify(lines));
}

type Address = { fullName: string; street: string; postalCode: string; city: string; country: string; region?: string };

/** Fills the checkout form (Polish UI). */
export async function fillCheckout(
  page: Page,
  o: { business?: { company: string; vatId?: string }; email: string; address: Address; payment: "stripe" | "bank_transfer" },
) {
  await page.goto("/pl/zamowienie");
  const form = page.locator("main");
  await expect(form.getByLabel("Adres e-mail")).toBeVisible();
  if (o.business) await form.getByLabel("Firma lub instytucja").check();
  await form.getByLabel("Adres e-mail").fill(o.email);
  await form.getByLabel("Telefon").fill("+48 600 000 000");
  if (o.business) {
    await form.getByLabel("Nazwa firmy lub instytucji").first().fill(o.business.company);
    if (o.business.vatId) await form.getByLabel("NIP lub numer VAT-UE").fill(o.business.vatId);
  }
  await form.getByLabel("Kraj").first().selectOption(o.address.country);
  await form.getByLabel(o.business ? "Osoba kontaktowa" : "Imię i nazwisko").first().fill(o.address.fullName);
  await form.getByLabel("Ulica i numer").first().fill(o.address.street);
  await form.getByLabel("Kod pocztowy").first().fill(o.address.postalCode);
  await form.getByLabel("Miejscowość").first().fill(o.address.city);
  if (o.address.region) await form.getByLabel(/Obwód|Województwo/).first().fill(o.address.region);
  await form.getByLabel(o.payment === "stripe" ? /Płatność online/ : /Przelew tradycyjny/).check();
  await form.getByRole("checkbox", { name: /Akceptuję/ }).check();
  await form.getByRole("checkbox", { name: /nie zostaną odsprzedane/ }).check();
  if (o.business) await form.getByRole("checkbox", { name: /w ramach prowadzonej działalności/ }).check();
}

export async function submitCheckout(page: Page) {
  await page.locator("main").getByRole("button", { name: "Zamawiam z obowiązkiem zapłaty" }).click();
}

export async function orderByEmail(email: string) {
  let order = null;
  await expect
    .poll(async () => {
      const { data } = await db().from("orders").select("*").eq("email", email).maybeSingle();
      order = data;
      return Boolean(data);
    })
    .toBe(true);
  return order as unknown as Database["public"]["Tables"]["orders"]["Row"];
}

/** Sends a correctly signed Stripe event to the shop's webhook (no real payment involved). */
export async function sendStripeEvent(request: APIRequestContext, type: string, object: Record<string, unknown>) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error("STRIPE_WEBHOOK_SECRET is required for e2e tests");
  const payload = JSON.stringify({
    id: `evt_e2e_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    object: "event",
    type,
    api_version: null,
    created: Math.floor(Date.now() / 1000),
    livemode: false,
    data: { object },
  });
  const header = Stripe.webhooks.generateTestHeaderString({ payload, secret });
  const res = await request.post("/api/stripe/webhook", { data: payload, headers: { "stripe-signature": header, "content-type": "application/json" } });
  expect(res.status(), await res.text()).toBe(200);
}

/** E-mails captured in test mode for a recipient (newest last). */
export async function outboxFor(to: string) {
  const files = await readdir(OUTBOX).catch(() => [] as string[]);
  const mails = await Promise.all(files.sort().map(async (f) => JSON.parse(await readFile(join(OUTBOX, f), "utf8"))));
  return mails.filter((m: { to: string | string[] }) => [m.to].flat().includes(to)) as { to: string; subject: string; text: string; attachments: string[] }[];
}

/** Removes orders (and related rows via cascade) created by e2e tests. */
export async function cleanupOrders(emails: string[]) {
  if (!emails.length) return;
  const { data } = await db().from("orders").select("id").in("email", emails);
  const ids = (data ?? []).map((o) => o.id);
  if (!ids.length) return;
  await db().from("withdrawals").delete().in("order_id", ids);
  await db().from("orders").delete().in("id", ids);
}

/** Switches sales on/off through the test-mode endpoint (also clears the settings cache). Returns the previous value. */
export async function setSales(request: APIRequestContext, enabled: boolean) {
  const { data } = await db().from("settings").select("value").eq("key", "sales_enabled").single();
  const res = await request.post("/api/e2e/settings", { data: { sales_enabled: enabled } });
  expect(res.status(), await res.text()).toBe(200);
  return data?.value === true;
}
