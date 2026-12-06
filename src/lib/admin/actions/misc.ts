"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { AppLocale } from "@/i18n/routing";
import { assertAdmin, audit } from "@/lib/admin/guard.server";
import { sendEmail } from "@/lib/email/send";
import { composeSimpleEmail } from "@/lib/email/simple-emails";
import { loadAllSettings } from "@/lib/orders/settings.server";
import { createAdminClient } from "@/lib/supabase/admin";
import { Constants } from "@/lib/supabase/database.types";
import type { ActionState } from "./orders";

const s = (form: FormData, k: string) => {
  const v = form.get(k);
  return typeof v === "string" ? v.trim() : "";
};

export async function updateRfqAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const parsed = z
    .object({ id: z.uuid(), status: z.enum(Constants.public.Enums.rfq_status), admin_notes: z.string().max(5000) })
    .safeParse({ id: s(form, "id"), status: s(form, "status"), admin_notes: s(form, "admin_notes") });
  if (!parsed.success) return { status: "error", message: "invalid" };
  const { id, ...data } = parsed.data;
  await createAdminClient().from("rfq_requests").update({ status: data.status, admin_notes: data.admin_notes || null }).eq("id", id);
  await audit(admin.id, "rfq_updated", "rfq", id, { status: data.status });
  revalidatePath("/[locale]/admin/rfq", "page");
  return { status: "ok" };
}

/** Free-text reply to a wholesale enquiry, sent in the shop layout; marks it as quoted. */
export async function replyRfqAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const parsed = z
    .object({ id: z.uuid(), subject: z.string().min(1).max(200), body: z.string().min(1).max(10000) })
    .safeParse({ id: s(form, "id"), subject: s(form, "subject"), body: s(form, "body") });
  if (!parsed.success) return { status: "error", message: "invalid" };
  const supabase = createAdminClient();
  const { data: rfq } = await supabase.from("rfq_requests").select("*").eq("id", parsed.data.id).single();
  if (!rfq) return { status: "error", message: "not_found" };
  const { public: settings } = await loadAllSettings();
  const mail = await composeSimpleEmail({
    locale: rfq.locale as AppLocale,
    company: settings.company,
    subject: parsed.data.subject,
    preview: parsed.data.subject,
    paragraphs: parsed.data.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean),
  });
  const sent = await sendEmail({ to: rfq.email, ...mail, replyTo: settings.company.email ?? undefined });
  if (!sent.ok) return { status: "error", message: sent.error };
  const note = `[${new Date().toISOString().slice(0, 16)}] ${parsed.data.subject}\n${parsed.data.body}`;
  await supabase
    .from("rfq_requests")
    .update({ status: rfq.status === "new" ? "quoted" : rfq.status, admin_notes: [rfq.admin_notes, note].filter(Boolean).join("\n\n") })
    .eq("id", rfq.id);
  await audit(admin.id, "rfq_replied", "rfq", rfq.id, { subject: parsed.data.subject });
  revalidatePath("/[locale]/admin/rfq", "page");
  return { status: "ok" };
}

export async function updateWithdrawalAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const parsed = z
    .object({ id: z.uuid(), status: z.enum(Constants.public.Enums.withdrawal_status), note: z.string().max(5000) })
    .safeParse({ id: s(form, "id"), status: s(form, "status"), note: s(form, "note") });
  if (!parsed.success) return { status: "error", message: "invalid" };
  const supabase = createAdminClient();
  const { data: w } = await supabase.from("withdrawals").update({ status: parsed.data.status, note: parsed.data.note || null }).eq("id", parsed.data.id).select("order_id").single();
  // A fully processed withdrawal marks the order as withdrawn.
  if (w && parsed.data.status === "refunded") {
    await supabase.rpc("set_order_status", { p_order_id: w.order_id, p_status: "withdrawn", p_note: "Odstąpienie od umowy", p_actor_id: admin.id });
  }
  await audit(admin.id, "withdrawal_updated", "withdrawal", parsed.data.id, { status: parsed.data.status });
  revalidatePath("/[locale]/admin/withdrawals", "page");
  return { status: "ok" };
}
