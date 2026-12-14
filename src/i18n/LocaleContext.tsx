"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { getMessages, isValidLocale, type Locale, type Messages } from "./index";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  t: Messages;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: "tr",
  setLocale: () => {},
  t: getMessages("tr"),
});

export function LocaleProvider({
  initialLocale = "tr",
  children,
}: {
  initialLocale?: Locale;
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    const saved = window.localStorage.getItem("alphy_locale");
    if (isValidLocale(saved) && saved !== locale) {
      setLocaleState(saved);
    }
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    window.localStorage.setItem("alphy_locale", next);
    document.cookie = `alphy_locale=${next}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = next;
  }, []);

  const t = getMessages(locale);

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
