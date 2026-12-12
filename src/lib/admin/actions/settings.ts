"use server";

import { revalidatePath, updateTag } from "next/cache";
import { assertAdmin, audit } from "@/lib/admin/guard.server";
import { buildSettingValue, type SettingsKey } from "@/lib/admin/settings-forms";
import { SETTINGS_CACHE_TAG } from "@/lib/settings/public";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import type { ActionState } from "./orders";

const KEYS: SettingsKey[] = [
  "company", "eu_responsible_person", "return_address", "bank_accounts", "lead_time_days", "allowed_countries",
  "shipping", "vat", "oss_enabled", "sales_enabled", "prices_visible", "thresholds", "legal", "notification_emails",
];

const PUBLIC_CREATABLE: SettingsKey[] = ["prices_visible"];

export async function saveSettingAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const key = String(form.get("key")) as SettingsKey;
  if (!KEYS.includes(key)) return { status: "error", message: "invalid_key" };
  const get = (n: string) => String(form.get(n) ?? "").trim();
  const getAll = (n: string) => form.getAll(n).map(String);
  const result = buildSettingValue(key, get, getAll);
  if (!result.ok) return { status: "error", message: result.error };
  const db = createAdminClient();
  const { data: updated, error } = await db
    .from("settings")
    .update({ value: result.value as Json, updated_by: admin.id })
    .eq("key", key)
    .select("key");
  if (error) return { status: "error", message: error.message };
  // Keys added after the database was set up may have no row yet: create it (public switches only).
  if (!updated?.length && PUBLIC_CREATABLE.includes(key)) {
    const { error: insertError } = await db
      .from("settings")
      .insert({ key, value: result.value as Json, is_public: true, updated_by: admin.id });
    if (insertError) return { status: "error", message: insertError.message };
  }
  await audit(admin.id, "setting_updated", "setting", key);
  updateTag(SETTINGS_CACHE_TAG);
  revalidatePath("/[locale]/admin/settings", "page");
  return { status: "ok" };
}
