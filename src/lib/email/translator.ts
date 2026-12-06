import "server-only";
import { createTranslator } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import type messagesPl from "../../../messages/pl.json";
import type adminPl from "../../../messages/admin/pl.json";

/** Translator usable outside a request (webhooks, emails, PDFs). */
export async function getMessagesFor(locale: AppLocale) {
  return (await import(`../../../messages/${locale}.json`)).default as typeof messagesPl;
}

export async function emailTranslator(locale: AppLocale) {
  const messages = await getMessagesFor(locale);
  return createTranslator({ locale, messages, namespace: "Emails" });
}

export async function proformaTranslator(locale: AppLocale) {
  const messages = await getMessagesFor(locale);
  return createTranslator({ locale, messages, namespace: "Proforma" });
}

/** Admin notifications are Polish-only (the admin panel is Polish, see docs/decyzje.md). */
export async function adminEmailTranslator() {
  const messages = (await import("../../../messages/admin/pl.json")).default as typeof adminPl;
  return createTranslator({ locale: "pl", messages, namespace: "AdminEmails" });
}
