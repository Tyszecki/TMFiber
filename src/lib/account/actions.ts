"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { redirect } from "@/i18n/navigation";
import { locales } from "@/i18n/routing";
import { cartLineSchema, countryCodeSchema } from "@/lib/checkout/schema";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type FormState = { status: "idle" | "saved" | "error"; error?: string };

const field = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === "string" ? v.trim() : "";
};

async function requireUser() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("not_authenticated");
  return { supabase, user: data.user };
}

const profileSchema = z.object({
  full_name: z.string().max(120),
  phone: z.string().max(32),
  customer_type: z.enum(["consumer", "business"]),
  company_name: z.string().max(160),
  vat_id: z.string().max(32),
  preferred_locale: z.enum(locales),
});

export async function saveProfileAction(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = profileSchema.safeParse({
    full_name: field(form, "full_name"),
    phone: field(form, "phone"),
    customer_type: field(form, "customer_type") || "consumer",
    company_name: field(form, "company_name"),
    vat_id: field(form, "vat_id"),
    preferred_locale: field(form, "preferred_locale") || "pl",
  });
  if (!parsed.success) return { status: "error", error: "invalid" };
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("profiles")
    .update({
      ...parsed.data,
      full_name: parsed.data.full_name || null,
      phone: parsed.data.phone || null,
      company_name: parsed.data.company_name || null,
      vat_id: parsed.data.vat_id || null,
    })
    .eq("id", user.id);
  if (error) return { status: "error", error: "server" };
  revalidatePath("/[locale]/account", "layout");
  return { status: "saved" };
}

const addressSchema = z.object({
  kind: z.enum(["billing", "shipping"]),
  full_name: z.string().min(1).max(120),
  company_name: z.string().max(160),
  street: z.string().min(1).max(200),
  postal_code: z.string().min(2).max(20),
  city: z.string().min(1).max(100),
  region: z.string().max(100),
  country_code: countryCodeSchema,
  phone: z.string().max(32),
});

export async function addAddressAction(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = addressSchema.safeParse(Object.fromEntries(["kind", "full_name", "company_name", "street", "postal_code", "city", "region", "country_code", "phone"].map((k) => [k, field(form, k)])));
  if (!parsed.success) return { status: "error", error: "invalid" };
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("addresses").insert({
    ...parsed.data,
    user_id: user.id,
    company_name: parsed.data.company_name || null,
    region: parsed.data.region || null,
    phone: parsed.data.phone || null,
  });
  if (error) return { status: "error", error: "server" };
  revalidatePath("/[locale]/account/addresses", "page");
  return { status: "saved" };
}

export async function deleteAddressAction(form: FormData) {
  const id = z.uuid().safeParse(field(form, "id"));
  if (!id.success) return;
  const { supabase } = await requireUser();
  await supabase.from("addresses").delete().eq("id", id.data);
  revalidatePath("/[locale]/account/addresses", "page");
}

/**
 * Deletes the account (GDPR). The auth user and profile, addresses and cart are removed;
 * orders stay with their e-mail and addresses because tax law requires keeping them.
 */
export async function deleteAccountAction(_prev: FormState, form: FormData): Promise<FormState> {
  const locale = z.enum(locales).catch("pl").parse(field(form, "locale"));
  const { supabase, user } = await requireUser();
  if (field(form, "confirmEmail").toLowerCase() !== (user.email ?? "").toLowerCase()) {
    return { status: "error", error: "confirm" };
  }
  const admin = createAdminClient();
  await admin.from("audit_log").insert({ actor_id: user.id, action: "account_deleted", entity_type: "user", entity_id: user.id });
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { status: "error", error: "server" };
  await supabase.auth.signOut();
  redirect({ href: "/", locale });
  return { status: "saved" };
}

/** Cart stored on the account (merged with the browser cart after signing in). */
export async function getServerCartAction() {
  try {
    const { supabase, user } = await requireUser();
    const { data } = await supabase.from("carts").select("lines").eq("user_id", user.id).maybeSingle();
    const parsed = z.array(cartLineSchema).safeParse(data?.lines ?? []);
    return parsed.success ? parsed.data : [];
  } catch {
    return null;
  }
}

export async function saveServerCartAction(lines: unknown) {
  const parsed = z.array(cartLineSchema).max(50).safeParse(lines);
  if (!parsed.success) return;
  try {
    const { supabase, user } = await requireUser();
    await supabase.from("carts").upsert({ user_id: user.id, lines: parsed.data });
  } catch {
    // not signed in – nothing to sync
  }
}
