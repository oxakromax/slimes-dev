export const locales = ["en", "es", "pt"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const htmlLang: Record<Locale, string> = { en: "en", es: "es", pt: "pt-BR" };
export const ogLocale: Record<Locale, string> = { en: "en_US", es: "es_CL", pt: "pt_BR" };

/** Public path for a locale: English lives at "/", the rest under their prefix. */
export function localePath(locale: Locale, hash = ""): string {
  const base = locale === defaultLocale ? "/" : `/${locale}`;
  return `${base}${hash}`;
}

export function isLocale(value: string | undefined): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

export const SITE_URL = "https://slimes.dev";

