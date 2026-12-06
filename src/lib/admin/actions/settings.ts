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
  "shipping", "vat", "oss_enabled", "sales_enabled", "thresholds", "legal", "notification_emails",
];

export async function saveSettingAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const key = String(form.get("key")) as SettingsKey;
  if (!KEYS.includes(key)) return { status: "error", message: "invalid_key" };
  const get = (n: string) => String(form.get(n) ?? "").trim();
  const getAll = (n: string) => form.getAll(n).map(String);
  const result = buildSettingValue(key, get, getAll);
  if (!result.ok) return { status: "error", message: result.error };
  const { error } = await createAdminClient()
    .from("settings")
    .update({ value: result.value as Json, updated_by: admin.id })
    .eq("key", key);
  if (error) return { status: "error", message: error.message };
  await audit(admin.id, "setting_updated", "setting", key);
  updateTag(SETTINGS_CACHE_TAG);
  revalidatePath("/[locale]/admin/settings", "page");
  return { status: "ok" };
}
