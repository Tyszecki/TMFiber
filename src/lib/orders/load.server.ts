import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { OrderWithItems } from "@/lib/email/order-emails";

export async function loadOrder(where: { id?: string; sessionId?: string; paymentIntentId?: string }) {
  const supabase = createAdminClient();
  let query = supabase.from("orders").select("*, order_items(*)");
  if (where.id) query = query.eq("id", where.id);
  else if (where.sessionId) query = query.eq("stripe_checkout_session_id", where.sessionId);
  else if (where.paymentIntentId) query = query.eq("stripe_payment_intent_id", where.paymentIntentId);
  else throw new Error("loadOrder: no criteria");
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(`Failed to load order: ${error.message}`);
  return data as OrderWithItems | null;
}
