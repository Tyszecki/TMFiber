"use client";

import { useAdminT } from "./use-admin-t";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/admin/actions/orders";

type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;

/** Form bound to an admin Server Action, with a submit button and a result message. */
export function ActionForm({
  action,
  submitLabel,
  children,
  hidden,
  variant = "secondary",
  className = "space-y-3",
  confirm,
}: {
  action: Action;
  submitLabel: string;
  children?: React.ReactNode;
  hidden?: Record<string, string>;
  variant?: "primary" | "secondary";
  className?: string;
  confirm?: string;
}) {
  const t = useAdminT("common");
  const tErr = useTranslations("Admin.errors" as never) as unknown as { (k: string): string; has: (k: string) => boolean };
  const errorText = (m?: string) => (m && tErr.has(m) ? tErr(m) : m);
  const [state, formAction, pending] = useActionState(action, { status: "idle" } as ActionState);
  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {hidden ? Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />) : null}
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant={variant} size="sm" disabled={pending}>
          {submitLabel}
        </Button>
        <span role="status" className="text-sm">
          {state.status === "ok" ? <span className="text-success-text">{t("saved")}</span> : null}
          {state.status === "error" ? <span className="text-danger-text">{t("error")}: {errorText(state.message)}</span> : null}
        </span>
      </div>
    </form>
  );
}

export const inputCls =
  "h-10 w-full rounded border border-graphite-700 bg-graphite-950 px-3 text-sm text-bone-100 focus-visible:border-sand-400";
export const textareaCls =
  "w-full rounded border border-graphite-700 bg-graphite-950 p-3 text-sm text-bone-100 focus-visible:border-sand-400";
