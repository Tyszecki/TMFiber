import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { DEFAULT_PUBLIC_SETTINGS, parsePublicSettings, type PublicSettings } from "./schema";

export const SETTINGS_CACHE_TAG = "settings";

/** Public settings (cached; revalidate with revalidateTag("settings") after admin edits). */
export async function getPublicSettings(): Promise<PublicSettings> {
  "use cache";
  cacheTag(SETTINGS_CACHE_TAG);
  cacheLife("hours");

  const supabase = createPublicClient();
  if (!supabase) return DEFAULT_PUBLIC_SETTINGS;

  const { data, error } = await supabase.from("settings").select("key, value").eq("is_public", true);
  if (error) {
    console.error("[settings] failed to load public settings", error.message);
    return DEFAULT_PUBLIC_SETTINGS;
  }
  return parsePublicSettings(data);
}
