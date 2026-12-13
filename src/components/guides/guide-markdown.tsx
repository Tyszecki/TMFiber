import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { getPathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { parseInternalLink, type GuideKey, type GuideSlugs } from "@/lib/guides/parse";

type Href = Parameters<typeof getPathname>[0]["href"];

/** Renders a guide body; `route:` and `guide:` links become localized internal URLs. */
export function GuideMarkdown({ body, locale, guideSlugs }: { body: string; locale: AppLocale; guideSlugs: Record<GuideKey, GuideSlugs> }) {
  function resolve(href: string | undefined): string | undefined {
    if (!href) return href;
    const link = parseInternalLink(href);
    if (!link) return href;
    if (link.kind === "route") return getPathname({ locale, href: link.href as Href });
    const slug = guideSlugs[link.key]?.[locale];
    return slug ? getPathname({ locale, href: { pathname: "/guides/[slug]", params: { slug } } }) : getPathname({ locale, href: "/guides" });
  }
  return (
    <div className="guide-body max-w-prose space-y-4 text-bone-100 [&_a]:text-sand-400 [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-bone-100 [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-2xl [&_h3]:mt-6 [&_h3]:text-xl [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_strong]:text-bone-100 [&_table]:w-full [&_table]:text-sm [&_td]:border [&_td]:border-graphite-700 [&_td]:p-2 [&_th]:border [&_th]:border-graphite-700 [&_th]:p-2 [&_th]:text-left [&_ul]:list-disc [&_ul]:pl-5">
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => {
            const target = resolve(href);
            const external = !!target && /^https?:\/\//.test(target);
            return (
              <a href={target} {...(external ? { rel: "noopener noreferrer" } : {})}>
                {children}
              </a>
            );
          },
          table: ({ children }) => (
            <div className="overflow-x-auto">
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {body}
      </Markdown>
    </div>
  );
}
