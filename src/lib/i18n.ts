export const LOCALES = ["th", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "th";

export function isValidLocale(value: string | undefined | null): value is Locale {
  return value === "th" || value === "en";
}

export function resolveLocale(value: string | undefined | null): Locale {
  return isValidLocale(value) ? value : DEFAULT_LOCALE;
}

export function localePath(locale: Locale, subpath: string): string {
  const clean = subpath.startsWith("/") ? subpath : `/${subpath}`;
  if (clean === "/") return `/${locale}`;
  return `/${locale}${clean}`;
}

export function swapLocalePath(pathname: string, targetLocale: Locale): string {
  const segments = pathname.split("/");
  if (segments.length > 1 && isValidLocale(segments[1])) {
    segments[1] = targetLocale;
    return segments.join("/") || `/${targetLocale}`;
  }
  return localePath(targetLocale, pathname);
}

import { th } from "@/dictionaries/th";
import { en } from "@/dictionaries/en";

export type Dictionary = typeof th;

export function getDictionary(locale: Locale): Dictionary {
  return locale === "en" ? en : th;
}
