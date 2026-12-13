"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { AppLocale } from "@/i18n/routing";

/**
 * Per-locale slugs of the page currently shown (product and guide pages), so the language
 * switcher can keep the user on the same product in another language.
 */
type Slugs = Partial<Record<AppLocale, string>>;

let current: Slugs | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function useAlternateSlugs(): Slugs | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => null,
  );
}

/** Rendered by product and guide pages; registers their slugs while mounted. */
export function RegisterAlternateSlugs({ slugs }: { slugs: Slugs }) {
  useEffect(() => {
    current = slugs;
    emit();
    return () => {
      if (current === slugs) {
        current = null;
        emit();
      }
    };
  }, [slugs]);
  return null;
}
