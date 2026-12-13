import { getTranslations } from "next-intl/server";
import { Check, SlidersHorizontal } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { filtersToQuery, type ShopFilters, type Sort } from "@/lib/catalog/filters";
import type { ProductType } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

type Query = Record<string, string>;

function FilterLink({ active, query, className, children }: { active: boolean; query: Query; className?: string; children: React.ReactNode }) {
  return (
    <Link href={{ pathname: "/shop", query }} scroll={false} aria-current={active ? "true" : undefined} className={className}>
      {children}
    </Link>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="border-t border-graphite-700 py-5 first:border-t-0 first:pt-0">
      <p className="tech-label mb-3">{label}</p>
      {children}
    </div>
  );
}

const withChange = (filters: ShopFilters, change: Partial<ShopFilters>) => filtersToQuery({ ...filters, ...change });

/** Product type tabs and sort links above the results. */
export async function ShopToolbar({
  filters,
  types,
  count,
  priceSort,
}: {
  filters: ShopFilters;
  types: ProductType[];
  count: number;
  /** False while prices are hidden: no "price ascending/descending" sort links. */
  priceSort: boolean;
}) {
  const t = await getTranslations("Shop");
  const typeLabel: Record<ProductType, string> = {
    spool: t("typeSpool"),
    module: t("typeModule"),
    kit: t("typeKit"),
    accessory: t("typeAccessory"),
  };
  const sorts: { value: Sort; label: string }[] = [
    { value: "default", label: t("sortDefault") },
    { value: "price_asc", label: t("sortPriceAsc") },
    { value: "price_desc", label: t("sortPriceDesc") },
    { value: "length", label: t("sortLength") },
  ].filter((s) => priceSort || !s.value.startsWith("price")) as { value: Sort; label: string }[];
  const tab = (active: boolean) =>
    cn(
      "-mb-px inline-flex h-11 items-center border-b-2 px-1 text-sm transition-colors duration-150",
      active ? "border-sand-400 text-bone-100" : "border-transparent text-bone-300 hover:text-bone-100",
    );

  return (
    <div className="space-y-4">
      {types.length > 1 ? (
        <nav aria-label={t("type")} className="flex gap-6 overflow-x-auto border-b border-graphite-700">
          <FilterLink active={!filters.type} query={withChange(filters, { type: null })} className={tab(!filters.type)}>
            {t("all")}
          </FilterLink>
          {types.map((type) => (
            <FilterLink key={type} active={filters.type === type} query={withChange(filters, { type })} className={tab(filters.type === type)}>
              {typeLabel[type]}
            </FilterLink>
          ))}
        </nav>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-bone-300" aria-live="polite">
          {t("results", { count })}
        </p>
        <div role="group" aria-label={t("sort")} className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="text-bone-300">{t("sort")}:</span>
          {sorts.map((s) => (
            <FilterLink
              key={s.value}
              active={filters.sort === s.value}
              query={withChange(filters, { sort: s.value })}
              className={cn(
                "py-1 transition-colors duration-150",
                filters.sort === s.value ? "text-sand-400 underline underline-offset-4" : "text-bone-100 hover:text-sand-300",
              )}
            >
              {s.label}
            </FilterLink>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Length and availability filters: sidebar on desktop, collapsible panel on mobile. */
export async function ShopFiltersPanel({ filters, lengths }: { filters: ShopFilters; lengths: number[] }) {
  const t = await getTranslations("Shop");
  const tCommon = await getTranslations("Common");
  const activeCount = (filters.length != null ? 1 : 0) + (filters.availability ? 1 : 0);
  const availability = [
    { value: null, label: t("all") },
    { value: "in_stock" as const, label: t("availabilityInStock") },
    { value: "preorder" as const, label: t("availabilityPreorder") },
  ];

  const body = (
    <div>
      {lengths.length ? (
        <Section label={t("length")}>
          <div className="grid grid-cols-3 gap-2">
            {lengths.map((length) => {
              const active = filters.length === length;
              return (
                <FilterLink
                  key={length}
                  active={active}
                  query={withChange(filters, { length: active ? null : length })}
                  className={cn(
                    "flex h-10 items-center justify-center rounded border font-mono text-sm font-tabular transition-colors duration-150",
                    active ? "border-sand-400 text-sand-400" : "border-graphite-700 text-bone-100 hover:border-signal-500",
                  )}
                >
                  {tCommon("lengthKm", { length })}
                </FilterLink>
              );
            })}
          </div>
        </Section>
      ) : null}
      <Section label={t("availability")}>
        <ul className="space-y-1">
          {availability.map((a) => {
            const active = (filters.availability ?? null) === a.value;
            return (
              <li key={a.label}>
                <FilterLink
                  active={active}
                  query={withChange(filters, { availability: a.value })}
                  className={cn(
                    "flex min-h-9 items-center gap-2 text-sm transition-colors duration-150",
                    active ? "text-bone-100" : "text-bone-300 hover:text-bone-100",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-4 items-center justify-center rounded-sm border",
                      active ? "border-sand-400 text-sand-400" : "border-graphite-700",
                    )}
                  >
                    {active ? <Check className="size-3" strokeWidth={2} /> : null}
                  </span>
                  {a.label}
                </FilterLink>
              </li>
            );
          })}
        </ul>
      </Section>
      {activeCount ? (
        <Link href="/shop" scroll={false} className="text-sm text-sand-400 underline underline-offset-4 hover:text-sand-300">
          {t("clearFilters")}
        </Link>
      ) : null}
    </div>
  );

  return (
    <>
      <details className="rounded border border-graphite-700 lg:hidden">
        <summary className="flex h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm">
          <SlidersHorizontal className="size-4" strokeWidth={1.5} aria-hidden />
          {t("filtersLabel")}
          {activeCount ? <span className="font-mono text-sand-400">({activeCount})</span> : null}
        </summary>
        <div className="border-t border-graphite-700 p-4">{body}</div>
      </details>
      <nav aria-label={t("filtersLabel")} className="hidden lg:block">
        {body}
      </nav>
    </>
  );
}
