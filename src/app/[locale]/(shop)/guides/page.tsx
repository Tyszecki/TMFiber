import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { TechLabel } from "@/components/ui/tech-label";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getGuideList } from "@/lib/guides/guides.server";
import { pageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Guides");
  return pageMetadata({ title: t("title"), description: t("metaDescription"), href: "/guides" });
}

export default async function GuidesPage() {
  const locale = (await getLocale()) as AppLocale;
  const [t, guides] = await Promise.all([getTranslations("Guides"), getGuideList(locale)]);
  return (
    <Container className="max-w-4xl py-12">
      <TechLabel>GUIDES // 01</TechLabel>
      <h1 className="mt-2 mb-4">{t("title")}</h1>
      <p className="mb-10 max-w-prose text-bone-300">{t("intro")}</p>
      <ul className="divide-y divide-graphite-700 border-y border-graphite-700">
        {guides.map((g, i) => (
          <li key={g.key}>
            <Link
              href={{ pathname: "/guides/[slug]", params: { slug: g.slug } }}
              className="group flex items-start gap-4 py-6 hover:bg-graphite-800"
            >
              <span className="tech-label mt-1 w-8 shrink-0">{String(i + 1).padStart(2, "0")}</span>
              <span className="flex-1">
                <span className="block text-xl text-bone-100 group-hover:text-sand-400">{g.title}</span>
                <span className="mt-2 block max-w-prose text-bone-300">{g.description}</span>
              </span>
              <ChevronRight className="mt-1 size-5 shrink-0 text-bone-300" strokeWidth={1.5} aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  );
}
