"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SpoolPlaceholder } from "@/components/ui/spool-placeholder";
import type { ProductImage } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

export function Gallery({ images, name }: { images: ProductImage[]; name: string }) {
  const t = useTranslations("Product");
  const [index, setIndex] = useState(0);
  const current = images[index];

  return (
    <section aria-label={t("gallery")}>
      <div className="relative aspect-square overflow-hidden rounded border border-graphite-700 bg-graphite-800">
        {current ? (
          <Image
            src={current.url}
            alt={current.alt || name}
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-contain p-6"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 p-10">
            <SpoolPlaceholder className="max-w-64" />
            <span className="tech-label">{t("noImage")}</span>
          </div>
        )}
      </div>
      {images.length > 1 ? (
        <ul className="mt-3 grid grid-cols-5 gap-2">
          {images.map((img, i) => (
            <li key={img.url}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={t("showImage", { index: i + 1 })}
                aria-current={i === index}
                className={cn(
                  "relative block aspect-square w-full overflow-hidden rounded border bg-graphite-800",
                  i === index ? "border-sand-400" : "border-graphite-700 hover:border-signal-500",
                )}
              >
                <Image src={img.url} alt="" fill sizes="96px" className="object-contain p-1" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
