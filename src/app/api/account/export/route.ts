import { createSupabaseServerClient } from "@/lib/supabase/server";

/** GDPR data export (JSON) of the signed-in user's data. */
export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return new Response("Unauthorized", { status: 401 });

  const [profile, addresses, orders, withdrawals] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", auth.user.id).maybeSingle(),
    supabase.from("addresses").select("*"),
    supabase.from("orders").select("*, order_items(*), order_status_history(to_status, created_at)"),
    supabase.from("withdrawals").select("*"),
  ]);
  const body = {
    exported_at: new Date().toISOString(),
    account: { id: auth.user.id, email: auth.user.email, created_at: auth.user.created_at },
    profile: profile.data,
    addresses: addresses.data ?? [],
    orders: orders.data ?? [],
    withdrawals: withdrawals.data ?? [],
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="tmfiber-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
