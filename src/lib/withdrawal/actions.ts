"use server";

import { z } from "zod";
import { locales, type AppLocale } from "@/i18n/routing";
import { emailTranslator, adminEmailTranslator } from "@/lib/email/translator";
import { adminRecipients, sendEmail } from "@/lib/email/send";
import { composeSimpleEmail } from "@/lib/email/simple-emails";
import { loadAllSettings } from "@/lib/orders/settings.server";
import { allowAttempt } from "@/lib/security/rate-limit.server";
import { verifyTurnstile } from "@/lib/security/turnstile.server";
import { createAdminClient } from "@/lib/supabase/admin";
import { remainingQuantities, withdrawalEligibility } from "./eligibility";

const lookupSchema = z.object({
  locale: z.enum(locales),
  number: z.string().trim().toUpperCase().regex(/^ZS-\d{4}-\d{6}$/),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  turnstileToken: z.string().optional(),
});

export type WithdrawalItem = { id: string; name: string; sku: string; qty: number; available: number };

export type LookupResult =
  | { status: "found"; number: string; orderDate: string; items: WithdrawalItem[]; deadline: string | null }
  | { status: "not_found" | "expired" | "closed" | "rate_limited" | "captcha" | "invalid"; deadline?: string };

async function findOrder(number: string, email: string) {
  const { data } = await createAdminClient()
    .from("orders")
    .select("id, number, email, locale, status, delivered_at, created_at, billing_address, order_items(id, sku, name_snapshot, qty), withdrawals(items)")
    .eq("number", number)
    .maybeSingle();
  // Same answer for "no such order" and "wrong e-mail" – nothing is revealed.
  if (!data || data.email.toLowerCase() !== email) return null;
  return data;
}

export async function lookupWithdrawalOrder(input: z.input<typeof lookupSchema>): Promise<LookupResult> {
  const parsed = lookupSchema.safeParse(input);
  if (!parsed.success) return { status: "invalid" };
  if (!(await verifyTurnstile(parsed.data.turnstileToken))) return { status: "captcha" };
  if (!(await allowAttempt("withdrawal", 10, 60 * 60))) return { status: "rate_limited" };

  const order = await findOrder(parsed.data.number, parsed.data.email);
  if (!order) return { status: "not_found" };
  const eligibility = withdrawalEligibility(order, new Date());
  if (eligibility.kind === "closed") return { status: "closed" };
  if (eligibility.kind === "expired") return { status: "expired", deadline: eligibility.deadline };

  const remaining = remainingQuantities(order.order_items, order.withdrawals);
  return {
    status: "found",
    number: order.number,
    orderDate: order.created_at,
    deadline: eligibility.deadline,
    items: order.order_items.map((i) => ({ id: i.id, name: i.name_snapshot, sku: i.sku, qty: i.qty, available: remaining[i.id] ?? 0 })),
  };
}

const submitSchema = lookupSchema.extend({
  items: z.array(z.object({ id: z.uuid(), qty: z.number().int().min(1).max(9999) })).min(1).max(50),
  confirm: z.literal(true),
});

export type SubmitResult = { status: "submitted"; submittedAt: string } | { status: "error"; reason: string };

/** Step 2 – "Potwierdzam odstąpienie od umowy": stores the statement with the exact time and sends the confirmation. */
export async function submitWithdrawal(input: z.input<typeof submitSchema>): Promise<SubmitResult> {
  const parsed = submitSchema.safeParse(input);
  if (!parsed.success) return { status: "error", reason: "invalid" };
  if (!(await allowAttempt("withdrawal-submit", 10, 60 * 60))) return { status: "error", reason: "rate_limited" };

  const order = await findOrder(parsed.data.number, parsed.data.email);
  if (!order) return { status: "error", reason: "not_found" };
  const eligibility = withdrawalEligibility(order, new Date());
  if (eligibility.kind !== "eligible") return { status: "error", reason: eligibility.kind };

  const remaining = remainingQuantities(order.order_items, order.withdrawals);
  const selected = parsed.data.items.map((sel) => {
    const item = order.order_items.find((i) => i.id === sel.id);
    return item && sel.qty <= (remaining[item.id] ?? 0) ? { item, qty: sel.qty } : null;
  });
  if (selected.some((s) => !s)) return { status: "error", reason: "invalid_items" };
  const lines = selected.map((s) => s!);

  const locale = parsed.data.locale as AppLocale;
  const t = await emailTranslator(locale);
  const fmtDate = (iso: string, withTime = false) =>
    new Intl.DateTimeFormat(locale, {
      dateStyle: "long",
      ...(withTime ? { timeStyle: "medium" } : {}),
      timeZone: "Europe/Warsaw",
    }).format(new Date(iso));
  const itemsText = lines.map((l) => `${l.item.name_snapshot} (${l.item.sku}) × ${l.qty}`).join("; ");
  const statement = t("withdrawal.statement", { items: itemsText, number: order.number, date: fmtDate(order.created_at) });

  const submittedAt = new Date().toISOString();
  const supabase = createAdminClient();
  const { data: row, error } = await supabase
    .from("withdrawals")
    .insert({
      order_id: order.id,
      email: parsed.data.email,
      items: lines.map((l) => ({ order_item_id: l.item.id, sku: l.item.sku, name: l.item.name_snapshot, qty: l.qty })),
      statement_text: statement,
      submitted_at: submittedAt,
    })
    .select("id")
    .single();
  if (error || !row) return { status: "error", reason: "server" };

  const { public: settings, private: privateSettings } = await loadAllSettings();
  const ret = settings.returnAddress;
  const mail = await composeSimpleEmail({
    locale,
    company: settings.company,
    subject: t("withdrawal.subject", { number: order.number }),
    preview: t("withdrawal.preview", { number: order.number }),
    paragraphs: [t("withdrawal.intro"), statement, t("withdrawal.nextSteps")],
    rows: [
      [t("withdrawal.submittedAt"), fmtDate(submittedAt, true)],
      [t("orderNumber"), order.number],
      [t("withdrawal.returnAddress"), ret ? `${ret.name}, ${ret.address}` : t("withdrawal.returnAddressPending")],
    ],
  });
  const sent = await sendEmail({ to: parsed.data.email, ...mail, idempotencyKey: `withdrawal/${row.id}` });
  if (sent.ok) await supabase.from("withdrawals").update({ confirmation_sent_at: new Date().toISOString() }).eq("id", row.id);

  const to = adminRecipients(privateSettings.notificationEmails.withdrawals);
  if (to.length) {
    const ta = await adminEmailTranslator();
    const adminMail = await composeSimpleEmail({
      locale: "pl",
      company: settings.company,
      greeting: false,
      subject: ta("withdrawal.subject", { number: order.number }),
      preview: ta("withdrawal.subject", { number: order.number }),
      paragraphs: [ta("withdrawal.intro"), statement],
      rows: [[ta("customer"), parsed.data.email]],
    });
    await sendEmail({ to, ...adminMail, idempotencyKey: `admin-withdrawal/${row.id}` });
  }
  return { status: "submitted", submittedAt };
}
