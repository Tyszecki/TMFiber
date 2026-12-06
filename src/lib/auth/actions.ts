"use server";

import { z } from "zod";
import { getPathname, redirect } from "@/i18n/navigation";
import { locales, type AppLocale } from "@/i18n/routing";
import { SITE_URL } from "@/lib/brand";
import { allowAttempt } from "@/lib/security/rate-limit.server";
import { verifyTurnstile } from "@/lib/security/turnstile.server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthFormState = { status: "idle" | "error" | "sent" | "done"; error?: AuthError };
export type AuthError = "invalid" | "credentials" | "rate_limited" | "captcha" | "weak_password" | "mismatch" | "server";

const localeSchema = z.enum(locales);
const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());
const passwordSchema = z.string().min(10).max(200);

const field = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === "string" ? v : "";
};

function callbackUrl(locale: AppLocale, next: "/account" | "/account/update-password") {
  const url = new URL(`${SITE_URL}/api/auth/callback`);
  url.searchParams.set("next", getPathname({ locale, href: next }));
  return url.toString();
}

export async function signInAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const locale = localeSchema.catch("pl").parse(field(form, "locale"));
  const parsed = z.object({ email: emailSchema, password: z.string().min(1).max(200) }).safeParse({
    email: field(form, "email"),
    password: field(form, "password"),
  });
  if (!parsed.success) return { status: "error", error: "invalid" };
  if (!(await verifyTurnstile(field(form, "turnstileToken")))) return { status: "error", error: "captcha" };
  if (!(await allowAttempt("login", 10, 15 * 60, parsed.data.email))) return { status: "error", error: "rate_limited" };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  // One generic message – never reveal whether the e-mail has an account.
  if (error) return { status: "error", error: "credentials" };
  await supabase.rpc("claim_guest_orders");
  redirect({ href: "/account", locale });
  return { status: "done" };
}

export async function signUpAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const locale = localeSchema.catch("pl").parse(field(form, "locale"));
  const parsed = z
    .object({
      email: emailSchema,
      password: passwordSchema,
      fullName: z.string().trim().max(120),
      acceptTerms: z.literal("on"),
    })
    .safeParse({
      email: field(form, "email"),
      password: field(form, "password"),
      fullName: field(form, "fullName"),
      acceptTerms: field(form, "acceptTerms"),
    });
  if (!parsed.success) {
    const weak = parsed.error.issues.some((i) => i.path[0] === "password");
    return { status: "error", error: weak ? "weak_password" : "invalid" };
  }
  if (field(form, "password") !== field(form, "passwordConfirm")) return { status: "error", error: "mismatch" };
  if (!(await verifyTurnstile(field(form, "turnstileToken")))) return { status: "error", error: "captcha" };
  if (!(await allowAttempt("signup", 5, 60 * 60))) return { status: "error", error: "rate_limited" };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: callbackUrl(locale, "/account"),
      data: { full_name: parsed.data.fullName, locale },
    },
  });
  if (error && error.status && error.status >= 500) return { status: "error", error: "server" };
  if (error?.code === "weak_password") return { status: "error", error: "weak_password" };
  // Same answer whether or not the address was already registered.
  return { status: "sent" };
}

export async function magicLinkAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const locale = localeSchema.catch("pl").parse(field(form, "locale"));
  const email = emailSchema.safeParse(field(form, "email"));
  if (!email.success) return { status: "error", error: "invalid" };
  if (!(await verifyTurnstile(field(form, "turnstileToken")))) return { status: "error", error: "captcha" };
  if (!(await allowAttempt("magic", 5, 60 * 60, email.data))) return { status: "error", error: "rate_limited" };
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signInWithOtp({
    email: email.data,
    options: { shouldCreateUser: false, emailRedirectTo: callbackUrl(locale, "/account") },
  });
  return { status: "sent" };
}

export async function resetPasswordAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const locale = localeSchema.catch("pl").parse(field(form, "locale"));
  const email = emailSchema.safeParse(field(form, "email"));
  if (!email.success) return { status: "error", error: "invalid" };
  if (!(await verifyTurnstile(field(form, "turnstileToken")))) return { status: "error", error: "captcha" };
  if (!(await allowAttempt("reset", 5, 60 * 60, email.data))) return { status: "error", error: "rate_limited" };
  const supabase = await createSupabaseServerClient();
  await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: callbackUrl(locale, "/account/update-password") });
  return { status: "sent" };
}

export async function updatePasswordAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const locale = localeSchema.catch("pl").parse(field(form, "locale"));
  const password = passwordSchema.safeParse(field(form, "password"));
  if (!password.success) return { status: "error", error: "weak_password" };
  if (field(form, "password") !== field(form, "passwordConfirm")) return { status: "error", error: "mismatch" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error) return { status: "error", error: error.code === "weak_password" ? "weak_password" : "credentials" };
  redirect({ href: "/account", locale });
  return { status: "done" };
}

export async function signOutAction(form: FormData) {
  const locale = localeSchema.catch("pl").parse(field(form, "locale"));
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect({ href: "/", locale });
}
