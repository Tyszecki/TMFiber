import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Tables } from "@/lib/supabase/database.types";

export type MyOrderSummary = Pick<
  Tables<"orders">,
  "id" | "number" | "status" | "payment_status" | "total_gross" | "currency" | "created_at"
>;

/** Orders of the signed-in user (RLS limits rows to the owner). */
export async function getMyOrders(): Promise<MyOrderSummary[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("orders")
    .select("id, number, status, payment_status, total_gross, currency, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  return data ?? [];
}

export type MyOrderDetail = Tables<"orders"> & {
  order_items: Tables<"order_items">[];
  order_status_history: Pick<Tables<"order_status_history">, "id" | "to_status" | "created_at">[];
  withdrawals: Pick<Tables<"withdrawals">, "id" | "status" | "submitted_at">[];
};

export async function getMyOrder(number: string): Promise<MyOrderDetail | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("orders")
    .select("*, order_items(*), order_status_history(id, to_status, created_at), withdrawals(id, status, submitted_at)")
    .eq("number", number)
    .maybeSingle();
  return (data as MyOrderDetail | null) ?? null;
}

/** Short-lived links to private documents of an order the user owns (checked by the caller). */
export async function proformaLink(path: string | null) {
  if (!path) return null;
  const { data } = await createAdminClient().storage.from("proformas").createSignedUrl(path, 600, { download: true });
  return data?.signedUrl ?? null;
}

export async function getMyAddresses() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("addresses").select("*").order("created_at");
  return data ?? [];
}
