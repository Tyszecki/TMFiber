import { ArrowDown, ArrowUp, Download } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { AppPathname } from "@/i18n/routing";

type StaticAdminPath = Extract<AppPathname, `/admin${string}`> extends infer P ? (P extends `${string}[${string}` ? never : P) : never;
type Query = Record<string, string | undefined>;

const clean = (q: Query) => Object.fromEntries(Object.entries(q).filter(([, v]) => v !== undefined && v !== "")) as Record<string, string>;

export const fieldCls = "h-10 rounded border border-graphite-700 bg-graphite-950 px-3 text-sm text-bone-100 focus-visible:border-sand-400";

export function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`text-sm ${className}`}>
      <span className="mb-1 block text-bone-300">{label}</span>
      {children}
    </label>
  );
}

/** Column header that sorts the list (click again to reverse). */
export function SortHeader({
  pathname,
  query,
  column,
  sort,
  dir,
  children,
  className = "",
}: {
  pathname: StaticAdminPath;
  query: Query;
  column: string;
  sort: string;
  dir: "asc" | "desc";
  children: React.ReactNode;
  className?: string;
}) {
  const active = sort === column;
  const nextDir = active && dir === "desc" ? "asc" : "desc";
  return (
    <th className={`py-2 pr-3 font-normal ${className}`} aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : undefined}>
      <Link href={{ pathname, query: clean({ ...query, sort: column, dir: nextDir }) }} className="inline-flex items-center gap-1 hover:text-bone-100">
        {children}
        {active ? dir === "asc" ? <ArrowUp className="size-3.5" strokeWidth={1.5} aria-hidden /> : <ArrowDown className="size-3.5" strokeWidth={1.5} aria-hidden /> : null}
      </Link>
    </th>
  );
}

export function Pagination({
  pathname,
  query,
  page,
  pages,
  labels,
}: {
  pathname: StaticAdminPath;
  query: Query;
  page: number;
  pages: number;
  labels: { prev: string; next: string; page: string; nav: string };
}) {
  if (pages <= 1) return null;
  const link = (p: number, text: string, rel: string) => (
    <Link href={{ pathname, query: clean({ ...query, page: p === 1 ? undefined : String(p) }) }} rel={rel} className="rounded border border-graphite-700 px-3 py-1.5 hover:border-bone-300">
      {text}
    </Link>
  );
  return (
    <nav aria-label={labels.nav} className="mt-4 flex items-center gap-3 text-sm">
      {page > 1 ? link(page - 1, labels.prev, "prev") : null}
      <span className="text-bone-300">{labels.page}</span>
      {page < pages ? link(page + 1, labels.next, "next") : null}
    </nav>
  );
}

/** Download link for the CSV export of the current (filtered) list. */
export function CsvLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} className="inline-flex h-9 items-center gap-2 rounded border border-bone-300 px-3 font-display text-sm font-medium uppercase tracking-[0.06em] hover:border-bone-100" download>
      <Download className="size-4" strokeWidth={1.5} aria-hidden />
      {label}
    </a>
  );
}

export function ResultCount({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-sm text-bone-300" role="status">{children}</p>;
}
