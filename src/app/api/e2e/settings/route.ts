import { revalidateTag } from "next/cache";
import { SETTINGS_CACHE_TAG } from "@/lib/settings/public";
import { createAdminClient } from "@/lib/supabase/admin";
import { isE2EMode } from "@/lib/testing/e2e-mode";

/** End-to-end tests only (404 otherwise): switches sales on/off and drops the settings cache immediately. */
export async function POST(request: Request) {
  if (!isE2EMode()) return new Response("Not found", { status: 404 });
  const body = (await request.json().catch(() => null)) as { sales_enabled?: unknown } | null;
  if (typeof body?.sales_enabled !== "boolean") return new Response("sales_enabled must be a boolean", { status: 400 });
  const { error } = await createAdminClient().from("settings").update({ value: body.sales_enabled }).eq("key", "sales_enabled");
  if (error) return new Response(error.message, { status: 500 });
  revalidateTag(SETTINGS_CACHE_TAG, { expire: 0 });
  return Response.json({ sales_enabled: body.sales_enabled });
}
