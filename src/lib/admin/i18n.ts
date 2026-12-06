import "server-only";
import { createTranslator } from "next-intl";
import type adminMessages from "../../../messages/admin/pl.json";

export type AdminMessages = typeof adminMessages;

export async function loadAdminMessages(): Promise<AdminMessages> {
  return (await import("../../../messages/admin/pl.json")).default;
}

/** Translator for the Polish-only admin panel (namespace "Admin"). */
export async function adminT() {
  const messages = await loadAdminMessages();
  return createTranslator({ locale: "pl", messages, namespace: "Admin" });
}
