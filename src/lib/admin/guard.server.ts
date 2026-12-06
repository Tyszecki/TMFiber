import "server-only";
import { notFound } from "next/navigation";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/user.server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";

/** Admin only. Everybody else gets a plain 404 (the panel's existence is not revealed). */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || user.profile?.role !== "admin") notFound();
  return user;
}

/** For Server Actions: throws instead of rendering a 404. */
export async function assertAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || user.profile?.role !== "admin") throw new Error("forbidden");
  return user;
}

/** Every admin action is written to the audit log (section 10). */
export async function audit(actorId: string, action: string, entityType: string, entityId: string, details: Json = {}) {
  const { error } = await createAdminClient()
    .from("audit_log")
    .insert({ actor_id: actorId, action, entity_type: entityType, entity_id: entityId, details });
  if (error) console.error("[audit] insert failed", error.message);
}
