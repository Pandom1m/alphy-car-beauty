import type { Locale } from "./types";

const CURRENCY_CONFIG: Record<Locale, { symbol: string; rateFromTry: number; code: string }> = {
  tr: { symbol: "₺", rateFromTry: 1, code: "TRY" },
  en: { symbol: "$", rateFromTry: 0.028, code: "USD" },
  de: { symbol: "€", rateFromTry: 0.026, code: "EUR" },
};

export function formatPrice(amountTry: number, locale: Locale): string {
  const cfg = CURRENCY_CONFIG[locale] ?? CURRENCY_CONFIG.tr;
  const converted = Math.round(amountTry * cfg.rateFromTry);
  const formatted = new Intl.NumberFormat(
    locale === "tr" ? "tr-TR" : locale === "de" ? "de-DE" : "en-US"
  ).format(converted);
  return locale === "tr" ? `${formatted} ${cfg.symbol}` : `${cfg.symbol}${formatted}`;
}

export function formatDateTime(dateInput: string | Date, locale: Locale): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const tag = locale === "tr" ? "tr-TR" : locale === "de" ? "de-DE" : "en-US";
  return new Intl.DateTimeFormat(tag, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function localized<T extends Record<string, unknown>>(
  obj: T,
  baseKey: string,
  locale: Locale
): string {
  const suffix = locale === "tr" ? "Tr" : locale === "de" ? "De" : "En";
  const val = obj[`${baseKey}${suffix}`];
  if (typeof val === "string" && val.length > 0) return val;
  const fallback = obj[`${baseKey}Tr`] ?? obj[`${baseKey}En`] ?? obj[`${baseKey}De`];
  return typeof fallback === "string" ? fallback : "";
}
