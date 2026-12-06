import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { filtersToQuery, type ShopFilters, type Sort } from "@/lib/catalog/filters";
import type { ProductType } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

function Chip({ active, query, children }: { active: boolean; query: Record<string, string>; children: React.ReactNode }) {
  return (
    <Link
      href={{ pathname: "/shop", query }}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex h-9 items-center rounded border px-3 text-sm transition-colors duration-150",
        active
          ? "border-sand-400 bg-sand-400 text-ink-900"
          : "border-graphite-700 text-bone-100 hover:border-olive-500",
      )}
    >
      {children}
    </Link>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="tech-label mr-1 w-full sm:w-auto">{label}</span>
      {children}
    </div>
  );
}

export async function ShopFiltersBar({
  filters,
  lengths,
  types,
}: {
  filters: ShopFilters;
  lengths: number[];
  types: ProductType[];
}) {
  const t = await getTranslations("Shop");
  const tCommon = await getTranslations("Common");
  const withChange = (change: Partial<ShopFilters>) => filtersToQuery({ ...filters, ...change });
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
  ];

  return (
    <nav aria-label={t("filtersLabel")} className="space-y-4 rounded border border-graphite-700 bg-graphite-800 p-4">
      <Group label={t("type")}>
        <Chip active={!filters.type} query={withChange({ type: null })}>
          {t("all")}
        </Chip>
        {types.map((type) => (
          <Chip key={type} active={filters.type === type} query={withChange({ type })}>
            {typeLabel[type]}
          </Chip>
        ))}
      </Group>
      {lengths.length ? (
        <Group label={t("length")}>
          <Chip active={filters.length == null} query={withChange({ length: null })}>
            {t("all")}
          </Chip>
          {lengths.map((length) => (
            <Chip key={length} active={filters.length === length} query={withChange({ length })}>
              <span className="font-mono font-tabular">{tCommon("lengthKm", { length })}</span>
            </Chip>
          ))}
        </Group>
      ) : null}
      <Group label={t("availability")}>
        <Chip active={!filters.availability} query={withChange({ availability: null })}>
          {t("all")}
        </Chip>
        <Chip active={filters.availability === "in_stock"} query={withChange({ availability: "in_stock" })}>
          {t("availabilityInStock")}
        </Chip>
        <Chip active={filters.availability === "preorder"} query={withChange({ availability: "preorder" })}>
          {t("availabilityPreorder")}
        </Chip>
      </Group>
      <Group label={t("sort")}>
        {sorts.map((s) => (
          <Chip key={s.value} active={filters.sort === s.value} query={withChange({ sort: s.value })}>
            {s.label}
          </Chip>
        ))}
      </Group>
    </nav>
  );
}
