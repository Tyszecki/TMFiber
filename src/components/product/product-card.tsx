import { Badge } from "@/components/ui/badge";
import { SpoolPlaceholder } from "@/components/ui/spool-placeholder";
import { cn } from "@/lib/utils";

export type ProductCardProps = {
  name: string;
  sku: string;
  /** Rendered price block (a client <PriceDisplay/> on real listings). */
  price: React.ReactNode;
  badge?: { tone: "in-stock" | "preorder" | "business" | "neutral"; label: string };
  featured?: boolean;
  media?: React.ReactNode;
  /** Wraps the product name, e.g. in a Link. The whole card becomes clickable via a stretched link. */
  renderName?: (name: React.ReactNode) => React.ReactNode;
  className?: string;
  children?: React.ReactNode;
};

/** Presentational product card; data fetching and links are added by callers. */
export function ProductCard({ name, sku, price, badge, featured, media, renderName, className, children }: ProductCardProps) {
  return (
    <article
      className={cn(
        "relative flex flex-col rounded border bg-graphite-800 transition-colors duration-150 focus-within:border-sand-400 hover:border-signal-500",
        featured ? "border-signal-600" : "border-graphite-700",
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-t border-b border-graphite-700 bg-graphite-900">
        {media ?? (
          <div className="flex h-full items-center justify-center p-6">
            <SpoolPlaceholder className="max-w-36" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="tech-label">SKU {sku}</span>
          {badge ? <Badge tone={badge.tone}>{badge.label}</Badge> : null}
        </div>
        <h3 className="text-lg">{renderName ? renderName(name) : name}</h3>
        <div className="mt-auto">{price}</div>
        {children}
      </div>
    </article>
  );
}
