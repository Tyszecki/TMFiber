import "server-only";
import { adminRecipients, sendEmail } from "@/lib/email/send";
import { composeAdminEmail, composeCustomerEmail, type OrderWithItems } from "@/lib/email/order-emails";
import { proformaNumber, renderProformaPdf } from "@/lib/pdf/proforma";
import type { PublicSettings } from "@/lib/settings/schema";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PrivateSettings } from "./settings.server";

const proformaFileName = (number: string) => `${proformaNumber(number).replaceAll("/", "-")}.pdf`;

/** Bank transfer: proforma PDF (stored privately), e-mail to the customer, notification to the admin. */
export async function sendOrderPlacedBankTransfer(
  order: OrderWithItems,
  settings: PublicSettings,
  privateSettings: PrivateSettings,
) {
  const bankAccount = privateSettings.bankAccounts[order.currency];
  const pdf = await renderProformaPdf({ order, company: settings.company, bankAccount });
  const path = `${order.id}/${proformaFileName(order.number)}`;
  const supabase = createAdminClient();
  const { error: uploadError } = await supabase.storage
    .from("proformas")
    .upload(path, pdf, { contentType: "application/pdf", upsert: true });
  if (uploadError) console.error("[orders] proforma upload failed", uploadError.message);
  else await supabase.from("orders").update({ proforma_path: path }).eq("id", order.id);

  const mail = await composeCustomerEmail("order_placed_bank", order, settings.company, { bankAccount });
  await sendEmail({
    to: order.email,
    ...mail,
    attachments: [{ filename: proformaFileName(order.number), content: pdf }],
    idempotencyKey: `order-placed/${order.id}`,
  });
  await notifyAdmin("new_order", order, settings, privateSettings);
}

export async function notifyAdmin(
  kind: "new_order" | "verification",
  order: OrderWithItems,
  settings: PublicSettings,
  privateSettings: PrivateSettings,
) {
  const to = adminRecipients(
    kind === "verification" ? privateSettings.notificationEmails.verification : privateSettings.notificationEmails.orders,
  );
  if (!to.length) {
    console.info(`[orders] no admin recipient configured for ${kind}`);
    return;
  }
  const mail = await composeAdminEmail(kind, order, settings.company);
  await sendEmail({ to, ...mail, idempotencyKey: `admin-${kind}/${order.id}` });
}

/** Signed, short-lived link to the stored proforma (private bucket). */
export async function proformaSignedUrl(path: string, expiresInSeconds = 60 * 60) {
  const { data } = await createAdminClient().storage.from("proformas").createSignedUrl(path, expiresInSeconds, {
    download: true,
  });
  return data?.signedUrl ?? null;
}
