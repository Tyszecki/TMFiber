import { describe, expect, it } from "vitest";
import { composeAdminEmail, composeCustomerEmail } from "@/lib/email/order-emails";
import { buildFakturowniaInvoice } from "@/lib/invoices/fakturownia";
import { renderProformaPdf } from "@/lib/pdf/proforma";
import { company, orderFixture } from "@/emails/fixtures";

describe("customer e-mails", () => {
  it("bank transfer e-mail has bank details, totals and the withdrawal link", async () => {
    const mail = await composeCustomerEmail("order_placed_bank", orderFixture(), company, {
      bankAccount: { holder: "TMfiber", iban: "PL00 0000 0000 0000 0000 0000 0000" },
    });
    expect(mail.subject).toBe("Zamówienie ZS-2026-000042 – dane do przelewu");
    expect(mail.html).toContain("PL00 0000 0000 0000 0000 0000 0000");
    expect(mail.html).toContain("3750,27");
    expect(mail.html).toContain("/pl/odstapienie-od-umowy");
    expect(mail.text).toContain("Odstąp od umowy");
  });

  it("is translated into the order language", async () => {
    const mail = await composeCustomerEmail(
      "payment_confirmed",
      orderFixture({ locale: "uk", currency: "EUR", vat_scheme: "export_zero" }),
      company,
    );
    expect(mail.subject).toContain("ZS-2026-000042");
    expect(mail.html).toContain('lang="uk"');
    expect(mail.html).toContain("/uk/vidmova-vid-dohovoru");
    expect(mail.html).not.toMatch(/Dzień dobry/);
  });

  it("verification hold e-mail is neutral", async () => {
    const mail = await composeCustomerEmail(
      "verification_hold",
      orderFixture({ flags: [{ code: "vat_id_invalid" }] }),
      company,
    );
    expect(mail.html).not.toContain("vat_id_invalid");
  });
});

describe("admin e-mails", () => {
  it("lists verification reasons in Polish", async () => {
    const mail = await composeAdminEmail(
      "verification",
      orderFixture({ flags: [{ code: "shipping_country_differs", detail: "PL→UA" }] }),
      company,
    );
    expect(mail.subject).toBe("Zamówienie ZS-2026-000042 wymaga weryfikacji");
    expect(mail.html).toContain("kraj dostawy inny niż kraj firmy (PL→UA)");
  });
});

describe("proforma PDF", () => {
  it("renders a PDF with Polish and Ukrainian text", async () => {
    const pl = await renderProformaPdf({ order: orderFixture(), company, bankAccount: null });
    expect(pl.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pl.length).toBeGreaterThan(5000);
    const uk = await renderProformaPdf({
      order: orderFixture({ locale: "uk", currency: "EUR", vat_scheme: "export_zero" }),
      company,
      bankAccount: { holder: "TMfiber", iban: "PL00", swift: "XXXXPLPW" },
    });
    expect(uk.subarray(0, 5).toString()).toBe("%PDF-");
  });
});

describe("Fakturownia mapping", () => {
  it("domestic invoice with 23% VAT and shipping", () => {
    const { invoice } = buildFakturowniaInvoice(orderFixture({ paid_at: "2026-12-07T10:00:00Z" }), company, "2026-12-07");
    expect(invoice).toMatchObject({ kind: "vat", currency: "PLN", sell_date: "2026-12-07", buyer_tax_no: "PL1234567890" });
    expect(invoice.positions).toEqual([
      expect.objectContaining({ quantity: 3, price_net: "1000.00", tax: 23, total_price_gross: "3690.00" }),
      expect.objectContaining({ name: "Transport", price_net: "49.00", tax: 23, total_price_gross: "60.27" }),
    ]);
  });

  it("intra-EU supply to a business (reverse charge) and export are zero-rated", () => {
    const wdt = buildFakturowniaInvoice(
      orderFixture({ vat_scheme: "eu_reverse_charge", currency: "EUR", vat_total: 0, vat_id: "DE123456789" }),
      company,
      "2026-12-07",
    ).invoice;
    expect(wdt).toMatchObject({ kind: "wdt", buyer_tax_no_kind: "nip_ue", exchange_currency: "PLN", exchange_kind: "nbp" });
    expect(wdt.positions[0].tax).toBe("0");
    const exp = buildFakturowniaInvoice(orderFixture({ vat_scheme: "export_zero", vat_id: "" }), company, "2026-12-07").invoice;
    expect(exp).toMatchObject({ kind: "export_products", buyer_tax_no_kind: "empty" });
  });
});
