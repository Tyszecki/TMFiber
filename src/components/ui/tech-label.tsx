import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Small monospace label, e.g. "SPEC // 01". Decorative motif – use sparingly. */
export function TechLabel({ className, ...props }: ComponentProps<"span">) {
  return <span className={cn("tech-label", className)} {...props} />;
}
