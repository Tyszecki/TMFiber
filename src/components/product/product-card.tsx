import { Badge } from "@/components/ui/badge";
import { SpoolPlaceholder } from "@/components/ui/spool-placeholder";
import { cn } from "@/lib/utils";

export type ProductCardProps = {
  name: string;
  sku: string;
  priceLabel: string;
  priceNote?: string;
  badge?: { tone: "in-stock" | "preorder" | "business"; label: string };
  featured?: boolean;
  className?: string;
  children?: React.ReactNode;
};

/** Presentational product card; data fetching and links are added by callers. */
export function ProductCard({ name, sku, priceLabel, priceNote, badge, featured, className, children }: ProductCardProps) {
  return (
    <article
      className={cn(
        "flex flex-col rounded border bg-graphite-800 transition-colors duration-150 hover:border-olive-500",
        featured ? "border-olive-600" : "border-graphite-700",
        className,
      )}
    >
      <div className="border-b border-graphite-700 bg-graphite-900 p-6">
        <SpoolPlaceholder className="mx-auto max-w-40" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="tech-label">SKU {sku}</span>
          {badge ? <Badge tone={badge.tone}>{badge.label}</Badge> : null}
        </div>
        <h3 className="text-lg">{name}</h3>
        <div className="mt-auto">
          <p className="font-mono text-xl text-bone-100 font-tabular">{priceLabel}</p>
          {priceNote ? <p className="text-xs text-bone-300">{priceNote}</p> : null}
        </div>
        {children}
      </div>
    </article>
  );
}
