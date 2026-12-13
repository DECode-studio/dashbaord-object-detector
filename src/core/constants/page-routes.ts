export const SUPPORTED_LOCALES = ["id", "en", "zh"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "id";

export function isSupportedLocale(value: string): value is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export const PAGE_ROUTES = {
  detector: (lang: Locale): string => `/${lang}`,
  analytics: (lang: Locale): string => `/${lang}/analytics`,
  labeling: (lang: Locale): string => `/${lang}/labeling`,
} as const;
