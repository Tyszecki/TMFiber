"use client";

import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { DropdownMenu } from "radix-ui";
import { Check, Globe } from "lucide-react";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { LOCALE_ENDONYMS } from "@/i18n/locale-names";
import { useAlternateSlugs } from "@/lib/alternate-slugs";

export function LanguageSwitcher() {
  const t = useTranslations("Header");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const [isPending, startTransition] = useTransition();
  const alternateSlugs = useAlternateSlugs();

  function switchTo(next: AppLocale) {
    // Product and guide URLs have a different slug in every language.
    const targetParams =
      (pathname === "/product/[slug]" || pathname === "/guides/[slug]") && alternateSlugs?.[next] ? { ...params, slug: alternateSlugs[next] } : params;
    startTransition(() => {
      router.replace(
        // @ts-expect-error -- params always match the current pathname
        { pathname, params: targetParams },
        { locale: next },
      );
    });
  }

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        className="inline-flex h-10 items-center gap-1.5 rounded px-2 font-mono text-sm uppercase text-bone-100 hover:bg-graphite-800 data-[state=open]:bg-graphite-800"
        disabled={isPending}
      >
        <Globe className="size-4" strokeWidth={1.5} aria-hidden />
        {/* Visible code first, so the accessible name starts with what is shown (WCAG 2.5.3). */}
        {locale}
        <span className="sr-only">{t("changeLanguage", { language: LOCALE_ENDONYMS[locale] })}</span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-48 rounded border border-graphite-700 bg-graphite-800 p-1"
        >
          <DropdownMenu.Label className="tech-label px-2 py-1.5">{t("language")}</DropdownMenu.Label>
          {routing.locales.map((l) => (
            <DropdownMenu.Item
              key={l}
              lang={l}
              onSelect={() => switchTo(l)}
              className="flex cursor-pointer items-center justify-between gap-4 rounded px-2 py-2 text-sm text-bone-100 outline-none data-[highlighted]:bg-graphite-700"
            >
              <span>{LOCALE_ENDONYMS[l]}</span>
              {l === locale ? <Check className="size-4 text-sand-400" strokeWidth={1.5} aria-hidden /> : null}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
