import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { getLocale, getTranslations } from "next-intl/server";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Container } from "@/components/ui/container";
import type { AppLocale } from "@/i18n/routing";
import { isProductionShop } from "@/lib/go-live";
import { getLegalDocument, type LegalDocName } from "@/lib/legal/documents";

const TITLE_KEY = { terms: "terms", privacy: "privacy", cookies: "cookies" } as const;

export function legalMetadata(name: LegalDocName) {
  return async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("Pages");
    return pageMetadata({ title: t(TITLE_KEY[name]), href: `/${name}` as "/terms" | "/privacy" | "/cookies" });
  };
}

/** Legal documents use the light "paper" theme for readability (docs/design.md). */
export async function LegalPage({ name }: { name: LegalDocName }) {
  const locale = (await getLocale()) as AppLocale;
  const [t, tl, doc] = await Promise.all([getTranslations("Pages"), getTranslations("Legal"), getLegalDocument(locale, name)]);
  return (
    <div className="bg-paper-50 text-ink-900">
      <Container className="py-12">
        {doc.status === "draft" && !isProductionShop() ? (
          <p role="note" className="mb-8 rounded border border-warning-ink bg-paper-50 px-4 py-3 font-mono text-sm text-warning-ink">
            {tl("draftBanner")}
          </p>
        ) : null}
        <p className="font-mono text-xs uppercase tracking-[0.08em] text-ink-900/70">{tl("version", { version: doc.version })}</p>
        <h1 className="mt-2 mb-8">{t(TITLE_KEY[name])}</h1>
        <div className="prose-doc [&_code]:font-mono [&_code]:text-sm [&_table]:mb-4 [&_table]:w-full [&_table]:text-sm [&_td]:border [&_td]:border-ink-900/20 [&_td]:p-2 [&_th]:border [&_th]:border-ink-900/20 [&_th]:p-2 [&_th]:text-left">
          <Markdown remarkPlugins={[remarkGfm]}>{doc.body}</Markdown>
        </div>
      </Container>
    </div>
  );
}
