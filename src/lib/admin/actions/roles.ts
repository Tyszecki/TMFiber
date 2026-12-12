"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertAdmin, audit } from "@/lib/admin/guard.server";
import { roleChangeProblem, type Role } from "@/lib/admin/roles";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState } from "./orders";

const s = (form: FormData, k: string) => {
  const v = form.get(k);
  return typeof v === "string" ? v.trim() : "";
};

async function adminCount() {
  const { count, error } = await createAdminClient().from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin");
  if (error) throw new Error(error.message);
  return count ?? 0;
}

/**
 * Changes a user's role. The check runs on the server with the current role read from the database;
 * the browser only sends the user id and the requested role.
 */
async function changeRole(actor: { id: string; email: string }, targetId: string, newRole: Role): Promise<ActionState> {
  const supabase = createAdminClient();
  const { data: target } = await supabase.from("profiles").select("id, email, role, anonymized_at").eq("id", targetId).maybeSingle();
  if (!target) return { status: "error", message: "not_found" };

  let emailConfirmed: boolean | undefined;
  if (newRole === "admin") {
    const { data } = await supabase.auth.admin.getUserById(targetId);
    emailConfirmed = Boolean(data.user?.email_confirmed_at);
  }
  const problem = roleChangeProblem({
    actorId: actor.id,
    targetId,
    currentRole: target.role,
    newRole,
    adminCount: await adminCount(),
    anonymized: Boolean(target.anonymized_at),
    emailConfirmed,
  });
  if (problem) return { status: "error", message: problem };

  const { error } = await supabase.from("profiles").update({ role: newRole }).eq("id", targetId).eq("role", target.role);
  if (error) return { status: "error", message: /last admin/.test(error.message) ? "last_admin" : error.message };

  // Two admins removing each other at the same moment could leave the shop without an admin: undo.
  // (The database trigger profiles_keep_one_admin prevents this too, once its migration is applied.)
  if (newRole === "customer" && (await adminCount()) === 0) {
    await supabase.from("profiles").update({ role: "admin" }).eq("id", targetId);
    return { status: "error", message: "last_admin" };
  }

  await audit(actor.id, newRole === "admin" ? "admin_granted" : "admin_revoked", "user", targetId, {
    email: target.email,
    by: actor.email,
    from: target.role,
    to: newRole,
  });
  revalidatePath("/[locale]/admin/admins", "page");
  revalidatePath("/[locale]/admin/customers", "page");
  revalidatePath("/[locale]/admin/customers/[id]", "page");
  return { status: "ok" };
}

export async function setUserRoleAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const parsed = z.object({ id: z.uuid(), role: z.enum(["customer", "admin"]) }).safeParse({ id: s(form, "id"), role: s(form, "role") });
  if (!parsed.success) return { status: "error", message: "invalid" };
  return changeRole(admin, parsed.data.id, parsed.data.role);
}

/** Grants the admin role to an existing account, found by its e-mail address. */
export async function grantAdminByEmailAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const parsed = z.email().max(254).safeParse(s(form, "email").toLowerCase());
  if (!parsed.success) return { status: "error", message: "invalid_email" };
  const { data: profile } = await createAdminClient().from("profiles").select("id").eq("email", parsed.data).maybeSingle();
  if (!profile) return { status: "error", message: "no_account" };
  return changeRole(admin, profile.id, "admin");
}
