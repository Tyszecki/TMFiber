import "server-only";
import { render, toPlainText } from "react-email";
import type { AppLocale } from "@/i18n/routing";
import { SITE_URL } from "@/lib/brand";
import type { CompanySettings } from "@/lib/settings/schema";
import { DetailsTable } from "@/emails/order-emails";
import { EmailLayout, P } from "@/emails/layout";
import { companyFooter, emailLinks, type RenderedEmail } from "./order-emails";
import { emailTranslator } from "./translator";

/** Plain notification e-mail: greeting, paragraphs, optional details table. */
export async function composeSimpleEmail(opts: {
  locale: AppLocale;
  company: CompanySettings;
  subject: string;
  preview: string;
  paragraphs: string[];
  rows?: [string, string][];
  withdrawFooter?: boolean;
  greeting?: boolean;
}): Promise<RenderedEmail> {
  const t = await emailTranslator(opts.locale);
  const html = await render(
    <EmailLayout
      lang={opts.locale}
      preview={opts.preview}
      brand={opts.company.brand_name}
      company={companyFooter(opts.company)}
      links={emailLinks(opts.locale)}
      labels={{
        seller: t("footerSeller"),
        automatic: t("footerAutomatic", { brand: opts.company.brand_name }),
        ...(opts.withdrawFooter ? { withdraw: t("withdraw"), withdrawInfo: t("withdrawInfo") } : {}),
      }}
    >
      {opts.greeting === false ? null : <P>{t("greeting")}</P>}
      {opts.paragraphs.map((p, i) => (
        <P key={i}>{p}</P>
      ))}
      {opts.rows?.length ? <DetailsTable rows={opts.rows} /> : null}
      <P>
        {t("signature")}
        <br />
        {t("team", { brand: opts.company.brand_name })}
      </P>
    </EmailLayout>,
  );
  return { subject: opts.subject, html, text: toPlainText(html) };
}

export const adminPanelUrl = (path: string) => `${SITE_URL}/pl/admin${path}`;
