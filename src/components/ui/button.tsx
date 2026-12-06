import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost";
type Size = "md" | "lg" | "sm";

const base =
  "inline-flex items-center justify-center gap-2 rounded border transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

const variants: Record<Variant, string> = {
  // One primary button per view.
  primary:
    "border-sand-400 bg-sand-400 text-ink-900 font-display font-semibold uppercase tracking-[0.06em] hover:border-sand-300 hover:bg-sand-300",
  secondary:
    "border-bone-300 bg-transparent text-bone-100 font-display font-medium uppercase tracking-[0.06em] hover:border-bone-100",
  ghost: "border-transparent bg-transparent text-bone-100 hover:bg-graphite-800",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-5 text-[0.95rem]",
  lg: "h-13 px-7 text-base",
};

export type ButtonProps = ComponentProps<"button"> & {
  variant?: Variant;
  size?: Size;
  /** Render the child element (e.g. a Link) with button styles. */
  asChild?: boolean;
};

export function Button({ variant = "primary", size = "md", asChild, className, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}
