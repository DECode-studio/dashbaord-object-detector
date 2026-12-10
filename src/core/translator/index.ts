import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "../constants/page-routes";
import { enDictionary } from "./dictionaries/en";
import { idDictionary } from "./dictionaries/id";
import { zhDictionary } from "./dictionaries/zh";
import type { TranslationDictionary } from "./types";

const DICTIONARIES: Record<Locale, TranslationDictionary> = {
  id: idDictionary,
  en: enDictionary,
  zh: zhDictionary,
};

export function resolveLocale(value: string | undefined): Locale {
  if (value && isSupportedLocale(value)) {
    return value;
  }
  return DEFAULT_LOCALE;
}

export function getTranslator(locale: Locale): TranslationDictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES[DEFAULT_LOCALE];
}

export type { TranslationDictionary };
