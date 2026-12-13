import { MessageCircle, Send } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { telegramUrl, whatsappUrl } from "@/lib/contact-channels";
import type { CompanySettings } from "@/lib/settings/schema";
import { cn } from "@/lib/utils";

/** WhatsApp / Telegram buttons from company settings; renders nothing when no number is set. */
export async function MessengerLinks({ company, compact = false, className }: { company: CompanySettings; compact?: boolean; className?: string }) {
  const t = await getTranslations("Contact");
  const links = [
    { key: "whatsapp", url: whatsappUrl(company.whatsapp), label: t("whatsapp"), Icon: MessageCircle },
    { key: "telegram", url: telegramUrl(company.telegram), label: t("telegram"), Icon: Send },
  ].filter((l): l is typeof l & { url: string } => !!l.url);
  if (!links.length) return null;

  if (compact) {
    return (
      <ul className={cn("flex flex-wrap gap-x-4 gap-y-1", className)}>
        {links.map(({ key, url, label, Icon }) => (
          <li key={key}>
            <a href={url} target="_blank" rel="noopener noreferrer" data-track={key} className="inline-flex min-h-6 items-center gap-1.5 text-bone-100 hover:text-sand-400">
              <Icon className="size-4 text-signal-300" strokeWidth={1.5} aria-hidden />
              {label}
            </a>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      {links.map(({ key, url, label, Icon }) => (
        <Button key={key} asChild variant="secondary">
          <a href={url} target="_blank" rel="noopener noreferrer" data-track={key}>
            <Icon strokeWidth={1.5} aria-hidden />
            {label}
          </a>
        </Button>
      ))}
    </div>
  );
}
