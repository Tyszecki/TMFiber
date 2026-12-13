import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Tone = "in-stock" | "preorder" | "business" | "neutral";

const tones: Record<Tone, string> = {
  "in-stock": "border-signal-300/60 text-signal-300",
  preorder: "border-warning/60 text-warning-text",
  business: "border-sand-400 text-sand-400",
  neutral: "border-graphite-700 text-bone-300",
};

export function Badge({ tone = "neutral", className, ...props }: ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-xs uppercase tracking-[0.06em]",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
