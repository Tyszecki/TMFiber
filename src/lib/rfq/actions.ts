"use server";

import { z } from "zod";
import { locales, type AppLocale } from "@/i18n/routing";
import { countryCodeSchema } from "@/lib/checkout/schema";
import { adminEmailTranslator, emailTranslator } from "@/lib/email/translator";
import { adminRecipients, sendEmail } from "@/lib/email/send";
import { composeSimpleEmail } from "@/lib/email/simple-emails";
import { loadAllSettings } from "@/lib/orders/settings.server";
import { allowAttempt } from "@/lib/security/rate-limit.server";
import { verifyTurnstile } from "@/lib/security/turnstile.server";
import { createAdminClient } from "@/lib/supabase/admin";

const rfqSchema = z
  .object({
    /** "contact" = short form on the contact page (no company or products); stored with the enquiries. */
    kind: z.enum(["rfq", "contact"]).default("rfq"),
    locale: z.enum(locales),
    companyName: z.string().trim().max(160).optional().default(""),
    contactName: z.string().trim().min(1).max(120),
    email: z.string().trim().toLowerCase().pipe(z.email()),
    phone: z.string().trim().max(32).optional().default(""),
    country: countryCodeSchema,
    vatId: z.string().trim().max(32).optional().default(""),
    items: z
      .array(z.object({ sku: z.string().trim().max(32), qty: z.number().int().min(1).max(1_000_000) }))
      .max(20)
      .default([]),
    endUser: z.string().trim().max(300).optional().default(""),
    intendedUse: z.string().trim().max(1000).optional().default(""),
    message: z.string().trim().max(5000).optional().default(""),
    privacy: z.literal(true),
    turnstileToken: z.string().optional(),
  })
  .superRefine((d, ctx) => {
    if (d.kind === "rfq" && !d.companyName) ctx.addIssue({ code: "custom", path: ["companyName"], message: "required" });
    if (d.kind === "contact" && !d.message) ctx.addIssue({ code: "custom", path: ["message"], message: "required" });
  });

export type RfqResult = { status: "sent" } | { status: "error"; reason: "invalid" | "captcha" | "rate_limited" | "server"; fields?: string[] };

/** Wholesale enquiry: stored for the admin panel, confirmation to the customer, notification to the admin. */
export async function submitRfqAction(input: z.input<typeof rfqSchema>): Promise<RfqResult> {
  const parsed = rfqSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", reason: "invalid", fields: [...new Set(parsed.error.issues.map((i) => String(i.path[0])))] };
  }
  if (!(await verifyTurnstile(parsed.data.turnstileToken))) return { status: "error", reason: "captcha" };
  if (!(await allowAttempt("rfq", 5, 60 * 60))) return { status: "error", reason: "rate_limited" };

  const d = parsed.data;
  const contact = d.kind === "contact";
  const ta = await adminEmailTranslator();
  const supabase = createAdminClient();
  const { data: row, error } = await supabase
    .from("rfq_requests")
    .insert({
      company_name: d.companyName || d.contactName,
      contact_name: d.contactName,
      email: d.email,
      phone: d.phone || null,
      country: d.country,
      vat_id: d.vatId || null,
      items: d.items.filter((i) => i.sku),
      end_user: d.endUser || null,
      intended_use: d.intendedUse || null,
      message: d.message || null,
      locale: d.locale,
      // Marks contact-page messages in the admin enquiry list.
      admin_notes: contact ? ta("contact.note") : null,
    })
    .select("id")
    .single();
  if (error || !row) return { status: "error", reason: "server" };

  const { public: settings, private: privateSettings } = await loadAllSettings();
  const t = await emailTranslator(d.locale as AppLocale);
  const itemsText = d.items.filter((i) => i.sku).map((i) => `${i.sku} × ${i.qty}`).join(", ");
  const mail = await composeSimpleEmail({
    locale: d.locale as AppLocale,
    company: settings.company,
    subject: t(contact ? "contact.subject" : "rfq.subject"),
    preview: t(contact ? "contact.preview" : "rfq.preview"),
    paragraphs: contact ? [t("contact.intro"), t("contact.next")] : [t("rfq.intro"), t("rfq.next")],
    rows: itemsText ? [[t("rfq.items"), itemsText]] : [],
  });
  await sendEmail({ to: d.email, ...mail, idempotencyKey: `rfq/${row.id}` });

  const to = adminRecipients(privateSettings.notificationEmails.rfq);
  if (to.length) {
    const subject = contact ? ta("contact.subject", { name: d.contactName }) : ta("rfq.subject", { company: d.companyName });
    const adminMail = await composeSimpleEmail({
      locale: "pl",
      company: settings.company,
      greeting: false,
      subject,
      preview: subject,
      paragraphs: [ta(contact ? "contact.intro" : "rfq.intro"), d.message].filter(Boolean),
      rows: [
        [ta("customer"), `${[d.companyName, d.contactName].filter(Boolean).join(", ")}, ${d.email} ${d.phone}`.trim()],
        [ta("country"), d.country],
        ...(itemsText ? ([[ta("rfq.items"), itemsText]] as [string, string][]) : []),
        ...(d.endUser ? ([[ta("rfq.endUser"), d.endUser]] as [string, string][]) : []),
        ...(d.intendedUse ? ([[ta("rfq.intendedUse"), d.intendedUse]] as [string, string][]) : []),
      ],
    });
    await sendEmail({ to, ...adminMail, replyTo: d.email, idempotencyKey: `admin-rfq/${row.id}` });
  }
  return { status: "sent" };
}
