import { csvResponse, toCsv } from "@/lib/admin/csv";
import { parseRfqFilters } from "@/lib/admin/rfq-list";
import { queryRfqs } from "@/lib/admin/rfq-list.server";
import { getCurrentUser } from "@/lib/auth/user.server";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (user?.profile?.role !== "admin") return new Response("Not found", { status: 404 });
  const f = parseRfqFilters(Object.fromEntries(new URL(req.url).searchParams));
  const { rfqs } = await queryRfqs(f, { all: true });
  const rows = [
    ["Data", "Status", "Firma", "Osoba", "E-mail", "Telefon", "Kraj", "NIP/VAT", "Produkty", "Użytkownik końcowy", "Zastosowanie", "Wiadomość", "Język", "Notatki"],
    ...rfqs.map((r) => [
      r.created_at.slice(0, 16).replace("T", " "), r.status, r.company_name, r.contact_name, r.email, r.phone, r.country, r.vat_id,
      (Array.isArray(r.items) ? (r.items as { sku?: string; qty?: number }[]) : []).map((i) => `${i.sku ?? "?"} x ${i.qty ?? "?"}`).join(", "),
      r.end_user, r.intended_use, r.message, r.locale, r.admin_notes,
    ]),
  ];
  return csvResponse(toCsv(rows), `zapytania-${new Date().toISOString().slice(0, 10)}.csv`);
}
