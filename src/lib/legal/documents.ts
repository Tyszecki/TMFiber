import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import type { AppLocale } from "@/i18n/routing";

export type LegalDocName = "terms" | "privacy" | "cookies";
export type LegalDocument = { version: string; status: "draft" | "final"; body: string };

/** Reads content/legal/{locale}/{name}.md (falls back to Polish). Simple `key: value` front matter. */
export async function getLegalDocument(locale: AppLocale, name: LegalDocName): Promise<LegalDocument> {
  "use cache";
  cacheLife("days");
  const read = (l: string) => readFile(path.join(process.cwd(), "content", "legal", l, `${name}.md`), "utf8");
  const raw = await read(locale).catch(() => read("pl"));
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  const meta = Object.fromEntries(
    (match?.[1] ?? "").split("\n").map((line) => line.split(":").map((s) => s.trim()) as [string, string]),
  );
  return {
    version: meta.version ?? "draft",
    status: meta.status === "final" ? "final" : "draft",
    body: match ? raw.slice(match[0].length) : raw,
  };
}
