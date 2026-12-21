import type { Locale } from "@/lib/i18n";
import { en } from "./en";
import { es } from "./es";
import { pt } from "./pt";
import type { Dictionary } from "./types";

const dictionaries: Record<Locale, Dictionary> = { en, es, pt };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
