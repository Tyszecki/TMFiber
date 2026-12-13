"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Input, Label } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import { recommendSpool } from "@/lib/catalog/spool-guide";
import { cn } from "@/lib/utils";

export type GuideSpool = {
  sku: string;
  name: string;
  slug: string;
  lengthKm: number;
  lengthLabel: string;
  weight: string | null;
  dimensions: string | null;
  availability: string;
};

/** Distance input + comparison table of all spools; the recommended spool is highlighted. */
export function SpoolSelector({ spools }: { spools: GuideSpool[] }) {
  const t = useTranslations("SpoolGuide");
  const id = useId();
  const [raw, setRaw] = useState("");
  const distance = Number(raw.replace(",", "."));
  const pick = raw.trim() ? recommendSpool(spools, distance) : null;
  const tooLong = raw.trim() !== "" && Number.isFinite(distance) && distance > 0 && !pick;

  return (
    <div className="space-y-10">
      <div className="rounded border border-graphite-700 bg-graphite-800 p-6">
        <Label htmlFor={`${id}-distance`}>{t("distanceLabel")}</Label>
        <div className="flex max-w-xs items-center gap-3">
          <Input
            id={`${id}-distance`}
            inputMode="decimal"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder="25"
            className="font-mono"
            aria-describedby={`${id}-result`}
          />
          <span className="tech-label">km</span>
        </div>
        <div id={`${id}-result`} aria-live="polite" className="mt-4 min-h-6">
          {pick ? (
            <p>
              {t.rich("result", {
                link: (c) => (
                  <Link href={{ pathname: "/product/[slug]", params: { slug: pick.slug } }} className="text-sand-400 underline underline-offset-4">
                    {c}
                  </Link>
                ),
                name: pick.name,
              })}
              {pick.weight ? <span className="text-bone-300"> {t("resultWeight", { weight: pick.weight })}</span> : null}
            </p>
          ) : tooLong ? (
            <p>
              {t.rich("tooLong", {
                link: (c) => (
                  <Link href="/wholesale" className="text-sand-400 underline underline-offset-4">
                    {c}
                  </Link>
                ),
              })}
            </p>
          ) : (
            <p className="text-bone-300">{t("hint")}</p>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded border border-graphite-700">
        <table className="w-full min-w-[40rem] border-collapse text-sm">
          <caption className="sr-only">{t("tableCaption")}</caption>
          <thead className="bg-graphite-950 text-left">
            <tr>
              <th scope="col" className="tech-label px-4 py-3 font-normal">{t("colLength")}</th>
              <th scope="col" className="tech-label px-4 py-3 font-normal">{t("colProduct")}</th>
              <th scope="col" className="tech-label px-4 py-3 font-normal">{t("colWeight")}</th>
              <th scope="col" className="tech-label px-4 py-3 font-normal">{t("colDimensions")}</th>
              <th scope="col" className="tech-label px-4 py-3 font-normal">{t("colAvailability")}</th>
            </tr>
          </thead>
          <tbody>
            {spools.map((s) => {
              const active = pick?.sku === s.sku;
              return (
                <tr key={s.sku} className={cn("border-t border-graphite-700", active && "bg-graphite-800 outline outline-1 -outline-offset-1 outline-signal-500")}>
                  <th scope="row" className="px-4 py-3 text-left font-mono text-base font-normal text-bone-100 font-tabular">
                    {s.lengthLabel}
                    {active ? <span className="sr-only"> – {t("recommended")}</span> : null}
                  </th>
                  <td className="px-4 py-3">
                    <Link href={{ pathname: "/product/[slug]", params: { slug: s.slug } }} className="text-bone-100 hover:text-sand-300">
                      {s.name}
                    </Link>
                    <span className="ml-2 font-mono text-xs text-bone-300">{s.sku}</span>
                  </td>
                  <td className="px-4 py-3 font-mono font-tabular">{s.weight ?? "—"}</td>
                  <td className="px-4 py-3 font-mono font-tabular">{s.dimensions ?? "—"}</td>
                  <td className="px-4 py-3 text-bone-300">{s.availability}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
