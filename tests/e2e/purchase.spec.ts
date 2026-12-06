import { expect, test } from "@playwright/test";
import {
  cleanupOrders, db, setSales, fillCheckout, orderByEmail, outboxFor, sendStripeEvent, setCart, submitCheckout, testProduct, uniqueEmail,
} from "./helpers";

/**
 * Purchase flows against the test Supabase project and Stripe test mode.
 * Payments are confirmed with signed webhook events (no card data is entered).
 */
test.describe.serial("purchases", () => {
  test.skip(({ isMobile }) => isMobile, "purchase flows run once, on desktop");

  const emails: string[] = [];
  let product: Awaited<ReturnType<typeof testProduct>>;
  let paidOrder: { id: string; number: string; email: string };
  let salesBefore = false;

  test.beforeAll(async ({ request }) => {
    product = await testProduct();
    salesBefore = await setSales(request, false);
  });

  test.afterAll(async ({ request }) => {
    await setSales(request, salesBefore);
    await cleanupOrders(emails);
    // Paid test orders consume stock – put it back.
    await db().from("products").update({ stock_qty: product.stock }).eq("id", product.id);
  });

  test("with sales switched off, products offer a quote and checkout is closed", async ({ page, request }) => {
    await page.goto(`/pl/produkt/${product.slugPl}`);
    const main = page.locator("main");
    await expect(main.getByRole("button", { name: "Dodaj do koszyka" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Koszyk/ })).toHaveCount(0);
    await main.getByRole("link", { name: "Zapytaj o ofertę" }).click();
    await page.waitForURL((url) => url.pathname === "/pl/hurt" && url.searchParams.get("product") === product.sku);
    await expect(main.locator("select").filter({ has: page.locator(`option[value="${product.sku}"]`) }).first()).toHaveValue(product.sku);

    await setCart(page, [{ productId: product.id, qty: 1 }]);
    await page.goto("/pl/zamowienie");
    await expect(main.getByText("Sklep wkrótce przyjmie zamówienia")).toBeVisible();
    await expect(main.getByRole("button", { name: "Zamawiam z obowiązkiem zapłaty" })).toHaveCount(0);

    // Switching sales on is a single settings change.
    await setSales(request, true);
    // A prerendered product page may be served stale once while it regenerates.
    await expect(async () => {
      await page.goto(`/pl/produkt/${product.slugPl}`);
      await expect(main.getByRole("button", { name: "Dodaj do koszyka" })).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 20_000 });
  });

  test("consumer in Poland pays online (domestic VAT)", async ({ page, request }) => {
    const email = uniqueEmail("pl");
    emails.push(email);
    await setCart(page, [{ productId: product.id, qty: 1 }]);
    await fillCheckout(page, {
      email,
      payment: "stripe",
      address: { fullName: "Jan Testowy", street: "Testowa 1", postalCode: "00-001", city: "Warszawa", country: "PL" },
    });
    await expect(page.getByText(/VAT 23%/).first()).toBeVisible();
    await submitCheckout(page);
    await page.waitForURL(/checkout\.stripe\.com/);

    const order = await orderByEmail(email);
    expect(order).toMatchObject({ vat_scheme: "domestic", currency: "PLN", status: "awaiting_payment", payment_method: "stripe" });
    expect(order.vat_total).toBeGreaterThan(0);

    await sendStripeEvent(request, "checkout.session.completed", {
      id: order.stripe_checkout_session_id, object: "checkout.session", payment_status: "paid",
      payment_intent: `pi_e2e_${order.number}`, metadata: { order_id: order.id }, client_reference_id: order.id,
    });
    await expect.poll(async () => (await db().from("orders").select("status").eq("id", order.id).single()).data?.status).toBe("paid");
    await expect.poll(async () => (await outboxFor(email)).length).toBeGreaterThan(0);
    paidOrder = { id: order.id, number: order.number, email };
  });

  test("EU business with a valid VAT number gets reverse charge", async ({ page }) => {
    const email = uniqueEmail("de");
    emails.push(email);
    await setCart(page, [{ productId: product.id, qty: 1 }]);
    await fillCheckout(page, {
      email,
      payment: "stripe",
      business: { company: "E2E Test GmbH", vatId: "DE E2E123456" },
      address: { fullName: "Erika Test", street: "Teststraße 1", postalCode: "10115", city: "Berlin", country: "DE" },
    });
    await page.getByRole("button", { name: "Sprawdź w VIES" }).click();
    await expect(page.getByText(/E2E Test GmbH/).last()).toBeVisible();
    await expect(page.getByText("VAT – odwrotne obciążenie (0%)").first()).toBeVisible();
    await submitCheckout(page);
    await page.waitForURL(/checkout\.stripe\.com/);
    const order = await orderByEmail(email);
    expect(order).toMatchObject({ vat_scheme: "eu_reverse_charge", currency: "EUR", customer_type: "business", vat_total: 0 });
  });

  test("delivery to Ukraine is an export with 0% VAT", async ({ page }) => {
    const email = uniqueEmail("ua");
    emails.push(email);
    await setCart(page, [{ productId: product.id, qty: 1 }]);
    await fillCheckout(page, {
      email,
      payment: "stripe",
      address: { fullName: "Olena Test", street: "Shevchenka 1", postalCode: "79000", city: "Lviv", country: "UA", region: "Lvivska" },
    });
    await expect(page.getByText("VAT – eksport (0%)").first()).toBeVisible();
    await submitCheckout(page);
    await page.waitForURL(/checkout\.stripe\.com/);
    const order = await orderByEmail(email);
    expect(order).toMatchObject({ vat_scheme: "export_zero", vat_total: 0 });
  });

  test("countries outside the list cannot be selected", async ({ page }) => {
    await setCart(page, [{ productId: product.id, qty: 1 }]);
    await page.goto("/pl/zamowienie");
    const select = page.locator("main").getByLabel("Kraj").first();
    await expect(select.locator("option[value=PL]")).toHaveCount(1);
    const options = await select.locator("option").evaluateAll((els) => els.map((e) => (e as HTMLOptionElement).value));
    expect(options).toEqual(expect.arrayContaining(["PL", "DE", "UA"]));
    for (const blocked of ["RU", "BY", "CN", "IR"]) expect(options).not.toContain(blocked);
  });

  test("business pays by bank transfer and downloads the proforma", async ({ page, request }) => {
    const email = uniqueEmail("transfer");
    emails.push(email);
    await setCart(page, [{ productId: product.id, qty: 2 }]);
    await fillCheckout(page, {
      email,
      payment: "bank_transfer",
      business: { company: "Test Sp. z o.o.", vatId: "1234567883" },
      address: { fullName: "Anna Testowa", street: "Prosta 2", postalCode: "00-850", city: "Warszawa", country: "PL" },
    });
    await submitCheckout(page);
    await page.waitForURL(/\/pl\/zamowienie\/sukces/);
    const link = page.getByRole("link", { name: /proform/i }).first();
    await expect(link).toBeVisible();
    const pdf = await request.get((await link.getAttribute("href"))!);
    expect(pdf.headers()["content-type"]).toContain("application/pdf");
    const order = await orderByEmail(email);
    expect(order).toMatchObject({ payment_method: "bank_transfer", status: "awaiting_payment", vat_scheme: "domestic" });
    await expect.poll(async () => (await outboxFor(email)).some((m) => m.attachments.some((a) => /\.pdf$/.test(a)))).toBe(true);
  });

  test("consumer withdraws from the contract without logging in", async ({ page }) => {
    await page.goto("/pl/odstapienie-od-umowy");
    const main = page.locator("main");
    await main.getByLabel("Numer zamówienia").fill(paidOrder.number);
    await main.getByLabel("Adres e-mail podany w zamówieniu").fill(paidOrder.email);
    await main.getByRole("button", { name: "Dalej" }).click();
    await main.locator('input[type="number"]').first().fill("1");
    await main.getByRole("button", { name: "Dalej" }).click();
    await main.getByRole("button", { name: "Potwierdzam odstąpienie od umowy" }).click();
    await expect(main.getByText("Oświadczenie zostało złożone")).toBeVisible();
    const { data } = await db().from("withdrawals").select("status").eq("order_id", paidOrder.id);
    expect(data).toEqual([{ status: "received" }]);
    await expect.poll(async () => (await outboxFor(paidOrder.email)).length).toBeGreaterThan(1);
  });

  test("admin changes the order status and the customer gets an e-mail", async ({ page }) => {
    const adminEmail = uniqueEmail("admin");
    const password = `E2e-${crypto.randomUUID()}`;
    const { data: created, error } = await db().auth.admin.createUser({ email: adminEmail, password, email_confirm: true });
    if (error) throw error;
    try {
      await db().from("profiles").update({ role: "admin" }).eq("id", created.user.id);
      await page.goto("/pl/konto/logowanie");
      const main = page.locator("main");
      await main.getByLabel("Adres e-mail").fill(adminEmail);
      await main.getByLabel("Hasło", { exact: true }).fill(password);
      await main.getByRole("button", { name: "Zaloguj się" }).click();
      await page.waitForURL((url) => !url.pathname.includes("logowanie"));

      const before = (await outboxFor(paidOrder.email)).length;
      await page.goto(`/pl/admin/orders/${paidOrder.id}`);
      await page.locator('select[name="status"]').first().selectOption("ordered_from_supplier");
      await page.getByRole("button", { name: "Zmień status" }).click();
      await expect(page.getByText("Zapisano.").first()).toBeVisible();
      await expect.poll(async () => (await db().from("orders").select("status").eq("id", paidOrder.id).single()).data?.status).toBe("ordered_from_supplier");
      await expect.poll(async () => (await outboxFor(paidOrder.email)).slice(before).some((m) => m.subject.includes(paidOrder.number))).toBe(true);
    } finally {
      await db().auth.admin.deleteUser(created.user.id);
    }
  });
});
