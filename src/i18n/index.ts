import { tr } from "./messages/tr";
import { en } from "./messages/en";
import { de } from "./messages/de";
import type { Locale, Messages } from "./types";

export const MESSAGES: Record<Locale, Messages> = { tr, en, de };

export function isValidLocale(v: unknown): v is Locale {
  return v === "tr" || v === "en" || v === "de";
}

export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale] ?? MESSAGES.tr;
}

export * from "./types";
export * from "./helpers";
