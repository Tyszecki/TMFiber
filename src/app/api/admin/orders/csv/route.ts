import { csvMoney, csvResponse, toCsv } from "@/lib/admin/csv";
import { parseOrderFilters } from "@/lib/admin/orders-list";
import { queryOrders } from "@/lib/admin/orders-list.server";
import { getCurrentUser } from "@/lib/auth/user.server";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (user?.profile?.role !== "admin") return new Response("Not found", { status: 404 });
  const f = parseOrderFilters(Object.fromEntries(new URL(req.url).searchParams));
  const { orders } = await queryOrders(f, { all: true });
  const rows = [
    ["Numer", "Data", "E-mail", "Telefon", "Firma", "NIP/VAT", "Typ", "Kraj", "Status", "Płatność", "Metoda", "Waluta", "Brutto", "Zwrócono", "Produkty", "Opłacono"],
    ...orders.map((o) => [
      o.number, o.created_at.slice(0, 16).replace("T", " "), o.email, o.phone, o.company_name, o.vat_id,
      o.customer_type === "business" ? "firma" : "osoba prywatna", o.shipping_country, o.status, o.payment_status, o.payment_method,
      o.currency, csvMoney(o.total_gross), csvMoney(o.amount_refunded), o.order_items.map((i) => `${i.sku} x ${i.qty}`).join(", "),
      o.paid_at?.slice(0, 16).replace("T", " ") ?? "",
    ]),
  ];
  return csvResponse(toCsv(rows), `zamowienia-${new Date().toISOString().slice(0, 10)}.csv`);
}
