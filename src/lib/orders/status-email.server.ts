import "server-only";
import type { AppLocale } from "@/i18n/routing";
import { emailTranslator, getMessagesFor } from "@/lib/email/translator";
import { sendEmail } from "@/lib/email/send";
import { composeSimpleEmail } from "@/lib/email/simple-emails";
import type { Enums } from "@/lib/supabase/database.types";
import { loadOrder } from "./load.server";
import { loadAllSettings } from "./settings.server";

/** Status change e-mail in the customer's language (with tracking details when shipped). */
export async function sendStatusEmail(orderId: string, status: Enums<"order_status">) {
  const order = await loadOrder({ id: orderId });
  if (!order) return { ok: false as const };
  const locale = order.locale as AppLocale;
  const [t, messages, { public: settings }] = await Promise.all([emailTranslator(locale), getMessagesFor(locale), loadAllSettings()]);
  const statusLabel = (messages.OrderStatus as Record<string, string>)[status] ?? status;
  const n = { number: order.number, status: statusLabel };

  const paragraphs = [t("status.intro", n)];
  const rows: [string, string][] = [[t("orderNumber"), order.number]];
  if (status === "shipped" && order.tracking_number) {
    paragraphs.push(t("status.shipped"));
    rows.push([t("status.carrier"), order.carrier ?? "—"], [t("status.trackingNumber"), order.tracking_number]);
    if (order.tracking_url) rows.push([t("status.trackingLink"), order.tracking_url]);
  } else if (status === "delivered") {
    paragraphs.push(t("status.delivered"));
  } else if (status === "cancelled") {
    paragraphs.push(t("status.cancelled"));
  }
  paragraphs.push(t("status.accountHint"));

  const mail = await composeSimpleEmail({
    locale,
    company: settings.company,
    subject: t("status.subject", n),
    preview: t("status.subject", n),
    paragraphs,
    rows,
    withdrawFooter: !["cancelled", "withdrawn", "refunded"].includes(status),
  });
  const sent = await sendEmail({ to: order.email, ...mail, idempotencyKey: `status/${order.id}/${status}` });
  return { ok: sent.ok };
}
