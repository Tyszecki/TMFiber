import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { Resend } from "resend";
import { e2eOutboxDir, isE2EMode } from "@/lib/testing/e2e-mode";

export type EmailAttachment = { filename: string; content: Buffer };

export type SendEmailInput = {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  attachments?: EmailAttachment[];
  replyTo?: string;
  /** Prevents duplicates when a webhook is retried (Resend keeps keys for 24 h). */
  idempotencyKey?: string;
};

export type SendEmailResult = { ok: true; id: string | null; skipped?: boolean } | { ok: false; error: string };

let resend: Resend | null = null;

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

/**
 * Sends a transactional e-mail via Resend. Without RESEND_API_KEY (local development) the
 * e-mail is not sent; only its recipient and subject are logged (never its content).
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  if (isE2EMode()) {
    // Test mode: keep the message locally so end-to-end tests can assert on it.
    const dir = e2eOutboxDir();
    await mkdir(dir, { recursive: true });
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const entry = { to: input.to, subject: input.subject, text: input.text ?? "", attachments: (input.attachments ?? []).map((a) => a.filename) };
    await writeFile(join(dir, `${id}.json`), JSON.stringify(entry));
    return { ok: true, id };
  }
  if (!isEmailConfigured()) {
    console.info(`[email] RESEND_API_KEY not set – skipped "${input.subject}"`);
    return { ok: true, id: null, skipped: true };
  }
  resend ??= new Resend(process.env.RESEND_API_KEY);
  const from = process.env.EMAIL_FROM?.trim() || "TMfiber <onboarding@resend.dev>";
  const { data, error } = await resend.emails.send(
    {
      from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      replyTo: input.replyTo,
      attachments: input.attachments?.map((a) => ({ filename: a.filename, content: a.content })),
    },
    input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : undefined,
  );
  if (error) {
    console.error(`[email] failed to send "${input.subject}": ${error.message}`);
    return { ok: false, error: error.message };
  }
  return { ok: true, id: data?.id ?? null };
}

/** Admin notification recipients: settings.notification_emails[kind] or ADMIN_NOTIFICATION_EMAIL. */
export function adminRecipients(configured: string[] | undefined): string[] {
  const list = (configured ?? []).filter(Boolean);
  if (list.length) return list;
  const fallback = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
  return fallback ? [fallback] : [];
}
