import { cn } from "@/lib/utils";

/**
 * Neutral spool silhouette (cylinder with a shaft) used until real product photos are uploaded.
 * Decorative: the product name is always rendered as text next to it.
 */
export function SpoolPlaceholder({ className, label }: { className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 240 240"
      className={cn("h-auto w-full text-graphite-700", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      {/* shaft */}
      <rect x="110" y="28" width="20" height="184" rx="2" />
      {/* flanges */}
      <ellipse cx="120" cy="64" rx="74" ry="18" />
      <ellipse cx="120" cy="176" rx="74" ry="18" />
      {/* wound body */}
      <path d="M62 64 v112 M178 64 v112" />
      <ellipse cx="120" cy="64" rx="58" ry="13" strokeDasharray="3 5" />
      {[84, 102, 120, 138, 156].map((y) => (
        <path key={y} d={`M62 ${y} q58 14 116 0`} strokeOpacity="0.55" />
      ))}
    </svg>
  );
}
