import { notFound } from "next/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { company, orderFixture } from "@/emails/fixtures";
import { composeAdminEmail, composeCustomerEmail, type CustomerEmailKind } from "@/lib/email/order-emails";

const CUSTOMER: CustomerEmailKind[] = ["order_placed_bank", "payment_confirmed", "verification_hold", "payment_failed"];
const ADMIN = ["admin_new_order", "admin_verification"] as const;

/** Development-only e-mail preview: /api/dev/emails?template=payment_confirmed&locale=de */
export async function GET(request: Request) {
  if (process.env.NODE_ENV === "production") notFound();
  const url = new URL(request.url);
  const template = url.searchParams.get("template");
  const locale = (url.searchParams.get("locale") ?? "pl") as AppLocale;

  if (!template) {
    const links = [...CUSTOMER, ...ADMIN]
      .map((tpl) =>
        `<li><b>${tpl}</b>: ${routing.locales.map((l) => `<a href="?template=${tpl}&locale=${l}">${l}</a>`).join(" ")}</li>`,
      )
      .join("");
    return new Response(`<!doctype html><meta charset="utf-8"><title>E-mails</title><ul style="font-family:sans-serif;line-height:2">${links}</ul>`, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  const order = orderFixture({
    locale,
    currency: locale === "pl" ? "PLN" : "EUR",
    flags: [{ code: "vies_unavailable" }, { code: "shipping_country_differs", detail: "PL→UA" }],
  });
  const mail = template.startsWith("admin_")
    ? await composeAdminEmail(template === "admin_verification" ? "verification" : "new_order", order, company)
    : await composeCustomerEmail(template as CustomerEmailKind, order, company, {
        bankAccount: { holder: company.legal_name ?? "TMFiber", iban: "PL00 0000 0000 0000 0000 0000 0000", swift: "TESTPLPW" },
      });
  return new Response(mail.html, { headers: { "Content-Type": "text/html; charset=utf-8", "X-Subject": encodeURIComponent(mail.subject) } });
}
