import { Fragment } from "react";
import { getTranslations } from "next-intl/server";
import { Check, ChevronDown, ChevronRight, Plus } from "lucide-react";
import { DIAGRAM_LINKS, DIAGRAM_NODES, highlightedNodes, type GuideKind } from "@/lib/catalog/product-guide";

const lines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);

/** "Who it is for" – 2–3 sentences per product kind. */
export async function ForWhom({ kind }: { kind: GuideKind }) {
  const t = await getTranslations("Product.guide");
  return <p className="max-w-prose text-lg text-bone-100">{t(`forWhom.${kind}`)}</p>;
}

/** Compatibility: what the product works with and what else has to be bought. */
export async function Compatibility({ kind }: { kind: Exclude<GuideKind, "accessory"> }) {
  const t = await getTranslations("Product.guide");
  const list = (key: "works" | "buy", Icon: typeof Check) => (
    <ul className="space-y-2">
      {lines(t(`${key}.${kind}`)).map((line) => (
        <li key={line} className="flex gap-3 border-b border-graphite-700 pb-2">
          <Icon className="mt-1 size-4 shrink-0 text-sand-400" strokeWidth={1.5} aria-hidden />
          {line}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <h3 className="tech-label mb-3">{t("worksWith")}</h3>
        {list("works", Check)}
      </div>
      <div>
        <h3 className="tech-label mb-3">{t("toBuy")}</h3>
        {list("buy", Plus)}
      </div>
    </div>
  );
}

/** Connection diagram: operator station → ground module → spool → sky module → flight controller and camera. */
export async function ConnectionDiagram({ kind, showNote }: { kind: Exclude<GuideKind, "accessory">; showNote: boolean }) {
  const t = await getTranslations("Product.guide");
  const highlighted = new Set(highlightedNodes(kind));
  return (
    <figure>
      <ol aria-label={t("diagramLabel")} className="flex flex-col items-stretch gap-1 lg:flex-row lg:items-center">
        {DIAGRAM_NODES.map((node, i) => {
          const on = highlighted.has(node);
          return (
            <Fragment key={node}>
              <li
                className={`flex flex-1 flex-col justify-center rounded border p-3 text-center lg:min-h-24 ${
                  on ? "border-sand-400 bg-graphite-800 text-bone-100" : "border-graphite-700 text-bone-300"
                }`}
              >
                <span>{t(`node.${node}`)}</span>
                {on ? <span className="tech-label mt-1 text-sand-400">{t("current")}</span> : null}
              </li>
              {i < DIAGRAM_LINKS.length ? (
                <li aria-hidden className="flex items-center justify-center gap-1 px-1 py-1 font-mono text-xs text-bone-300 lg:flex-col">
                  <span className="whitespace-nowrap">{DIAGRAM_LINKS[i]}</span>
                  <ChevronDown className="size-4 lg:hidden" strokeWidth={1.5} />
                  <ChevronRight className="hidden size-4 lg:block" strokeWidth={1.5} />
                </li>
              ) : null}
            </Fragment>
          );
        })}
      </ol>
      {showNote ? <figcaption className="mt-4 text-sm text-bone-300">{t("diagramNote")}</figcaption> : null}
    </figure>
  );
}
