"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldHint, Input, Label } from "@/components/ui/input";
import { Turnstile } from "@/components/ui/turnstile";
import { Link } from "@/i18n/navigation";
import {
  magicLinkAction,
  resetPasswordAction,
  signInAction,
  signUpAction,
  updatePasswordAction,
  type AuthFormState,
} from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

const initial: AuthFormState = { status: "idle" };

function Status({ state, sentKey }: { state: AuthFormState; sentKey?: "sentMagic" | "sentReset" | "sentSignup" }) {
  const t = useTranslations("Auth");
  if (state.status === "error" && state.error) {
    return (
      <p role="alert" className="rounded border border-danger p-3 text-sm text-danger-text">
        {t(`errors.${state.error}`)}
      </p>
    );
  }
  if (state.status === "sent" && sentKey) {
    return (
      <p role="status" className="rounded border border-success p-3 text-sm text-success-text">
        {t(sentKey)}
      </p>
    );
  }
  return null;
}

function TextField(props: { name: string; label: string; type?: string; autoComplete?: string; hint?: string; required?: boolean }) {
  const id = useId();
  return (
    <div>
      <Label htmlFor={id}>{props.label}</Label>
      <Input
        id={id}
        name={props.name}
        type={props.type ?? "text"}
        autoComplete={props.autoComplete}
        required={props.required ?? true}
        aria-describedby={props.hint ? `${id}-hint` : undefined}
      />
      {props.hint ? <FieldHint id={`${id}-hint`}>{props.hint}</FieldHint> : null}
    </div>
  );
}

export function LoginForm({ turnstileSiteKey }: { turnstileSiteKey: string | null }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [pwState, pwAction, pwPending] = useActionState(signInAction, initial);
  const [mlState, mlAction, mlPending] = useActionState(magicLinkAction, initial);

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label={t("loginMethod")} className="grid grid-cols-2 gap-2">
        {(["password", "magic"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              "rounded border px-3 py-2 text-sm",
              mode === m ? "border-sand-400 bg-graphite-800" : "border-graphite-700 hover:border-signal-500",
            )}
          >
            {m === "password" ? t("withPassword") : t("withLink")}
          </button>
        ))}
      </div>

      {mode === "password" ? (
        <form action={pwAction} className="space-y-4">
          <input type="hidden" name="locale" value={locale} />
          <TextField name="email" label={t("email")} type="email" autoComplete="email" />
          <TextField name="password" label={t("password")} type="password" autoComplete="current-password" />
          <Turnstile siteKey={turnstileSiteKey} />
          <Status state={pwState} />
          <Button type="submit" className="w-full" disabled={pwPending}>
            {t("signIn")}
          </Button>
          <Link href="/account/reset-password" className="block text-sm text-sand-400 underline underline-offset-4">
            {t("forgotPassword")}
          </Link>
        </form>
      ) : (
        <form action={mlAction} className="space-y-4">
          <input type="hidden" name="locale" value={locale} />
          <TextField name="email" label={t("email")} type="email" autoComplete="email" hint={t("magicHint")} />
          <Turnstile siteKey={turnstileSiteKey} />
          <Status state={mlState} sentKey="sentMagic" />
          <Button type="submit" className="w-full" disabled={mlPending}>
            {t("sendLink")}
          </Button>
        </form>
      )}

      <p className="text-sm text-bone-300">
        {t("noAccount")}{" "}
        <Link href="/account/register" className="text-sand-400 underline underline-offset-4">
          {t("register")}
        </Link>
      </p>
    </div>
  );
}

export function RegisterForm({ turnstileSiteKey }: { turnstileSiteKey: string | null }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const id = useId();
  const [state, action, pending] = useActionState(signUpAction, initial);
  if (state.status === "sent") return <Status state={state} sentKey="sentSignup" />;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <TextField name="fullName" label={t("fullName")} autoComplete="name" required={false} />
      <TextField name="email" label={t("email")} type="email" autoComplete="email" />
      <TextField name="password" label={t("password")} type="password" autoComplete="new-password" hint={t("passwordHint")} />
      <TextField name="passwordConfirm" label={t("passwordConfirm")} type="password" autoComplete="new-password" />
      <label className="flex items-start gap-3 text-sm" htmlFor={`${id}-terms`}>
        <input id={`${id}-terms`} type="checkbox" name="acceptTerms" required className="mt-1 size-4 accent-sand-400" />
        <span>
          {t.rich("acceptTerms", {
            terms: (c) => (
              <Link href="/terms" target="_blank" className="text-sand-400 underline underline-offset-4">
                {c}
              </Link>
            ),
            privacy: (c) => (
              <Link href="/privacy" target="_blank" className="text-sand-400 underline underline-offset-4">
                {c}
              </Link>
            ),
          })}
        </span>
      </label>
      <Turnstile siteKey={turnstileSiteKey} />
      <Status state={state} />
      <Button type="submit" className="w-full" disabled={pending}>
        {t("createAccount")}
      </Button>
      <p className="text-sm text-bone-300">
        {t("haveAccount")}{" "}
        <Link href="/account/login" className="text-sand-400 underline underline-offset-4">
          {t("signIn")}
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ turnstileSiteKey }: { turnstileSiteKey: string | null }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const [state, action, pending] = useActionState(resetPasswordAction, initial);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <p className="text-bone-300">{t("resetIntro")}</p>
      <TextField name="email" label={t("email")} type="email" autoComplete="email" />
      <Turnstile siteKey={turnstileSiteKey} />
      <Status state={state} sentKey="sentReset" />
      <Button type="submit" className="w-full" disabled={pending || state.status === "sent"}>
        {t("sendResetLink")}
      </Button>
    </form>
  );
}

export function UpdatePasswordForm() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const [state, action, pending] = useActionState(updatePasswordAction, initial);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <TextField name="password" label={t("newPassword")} type="password" autoComplete="new-password" hint={t("passwordHint")} />
      <TextField name="passwordConfirm" label={t("passwordConfirm")} type="password" autoComplete="new-password" />
      <Status state={state} />
      <Button type="submit" className="w-full" disabled={pending}>
        {t("savePassword")}
      </Button>
    </form>
  );
}
