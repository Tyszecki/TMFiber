import { connection } from "next/server";
import { customersCsvRows, filterCustomers, parseCustomerFilters, sortCustomers } from "@/lib/admin/customers";
import { loadCustomers } from "@/lib/admin/customers.server";
import { csvResponse, toCsv } from "@/lib/admin/csv";
import { getCurrentUser } from "@/lib/auth/user.server";

export async function GET(req: Request) {
  await connection();
  const user = await getCurrentUser();
  if (user?.profile?.role !== "admin") return new Response("Not found", { status: 404 });
  const f = parseCustomerFilters(Object.fromEntries(new URL(req.url).searchParams));
  const rows = sortCustomers(filterCustomers(await loadCustomers(), f), f);
  return csvResponse(toCsv(customersCsvRows(rows)), `klienci-${new Date().toISOString().slice(0, 10)}.csv`);
}
