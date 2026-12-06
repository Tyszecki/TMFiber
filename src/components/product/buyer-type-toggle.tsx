"use client";

import { useTranslations } from "next-intl";
import { Switch } from "radix-ui";
import { useId } from "react";
import { setBuyerType, useBuyerType } from "@/lib/buyer-type";
import { cn } from "@/lib/utils";

export function BuyerTypeToggle({ className, showHint = true }: { className?: string; showHint?: boolean }) {
  const t = useTranslations("BuyerType");
  const buyerType = useBuyerType();
  const id = useId();

  return (
    <div className={cn("flex items-start gap-3", className)}>
      <Switch.Root
        id={id}
        checked={buyerType === "business"}
        onCheckedChange={(checked) => setBuyerType(checked ? "business" : "consumer")}
        aria-describedby={showHint ? `${id}-hint` : undefined}
        className="relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer rounded border border-graphite-700 bg-graphite-950 transition-colors duration-150 data-[state=checked]:border-sand-400 data-[state=checked]:bg-sand-400"
      >
        <Switch.Thumb className="block size-4 translate-x-0.5 translate-y-[3px] rounded-sm bg-bone-300 transition-transform duration-150 data-[state=checked]:translate-x-[22px] data-[state=checked]:bg-ink-900" />
      </Switch.Root>
      <div>
        <label htmlFor={id} className="cursor-pointer text-sm font-medium text-bone-100">
          {t("label")}
        </label>
        {showHint ? (
          <p id={`${id}-hint`} className="text-xs text-bone-300">
            {t("hint")}
          </p>
        ) : null}
      </div>
    </div>
  );
}
