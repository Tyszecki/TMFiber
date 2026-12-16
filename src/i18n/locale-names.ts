import type { AppLocale } from "./routing";

/**
 * Language names in their own language (endonyms). Shown in the language switcher
 * identically in every UI language, so they are data, not translatable UI copy.
 */
export const LOCALE_ENDONYMS: Record<AppLocale, string> = {
  pl: "Polski",
  en: "English",
  uk: "Українська",
  de: "Deutsch",
  fr: "Français",
  it: "Italiano",
  sv: "Svenska",
  da: "Dansk",
  nb: "Norsk bokmål",
  fi: "Suomi",
  zh: "简体中文",
};
