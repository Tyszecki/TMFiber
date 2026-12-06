"use client";

import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { MAIN_NAV } from "./nav-items";

export function MobileMenu() {
  const t = useTranslations("Nav");
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        className="inline-flex size-10 items-center justify-center rounded text-bone-100 hover:bg-graphite-800 lg:hidden"
        aria-label={t("openMenu")}
      >
        <Menu className="size-5" strokeWidth={1.5} aria-hidden />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-graphite-950/80" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xs flex-col border-l border-graphite-700 bg-graphite-900 p-4">
          <div className="mb-6 flex items-center justify-between">
            <Dialog.Title className="tech-label">{t("menuTitle")}</Dialog.Title>
            <Dialog.Close
              className="inline-flex size-10 items-center justify-center rounded text-bone-100 hover:bg-graphite-800"
              aria-label={t("closeMenu")}
            >
              <X className="size-5" strokeWidth={1.5} aria-hidden />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">{t("mainLabel")}</Dialog.Description>
          <nav aria-label={t("mainLabel")}>
            <ul className="flex flex-col">
              {MAIN_NAV.map((item) => (
                <li key={item.href} className="border-b border-graphite-700">
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="block py-3 font-display text-lg uppercase tracking-[0.04em] text-bone-100 hover:text-sand-400"
                  >
                    {t(item.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
