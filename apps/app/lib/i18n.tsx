"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useEffect } from "react";
import type { Locale } from "@/lib/locales";
import { ru } from "@/lib/ru";

// The English text is the key; a missing translation falls back to it.
const dictionaries: Record<Locale, Record<string, string>> = { en: {}, ru };

const LocaleContext = createContext<Locale>("en");

export function I18nProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  // <html> renders outside the Suspense that reads the cookie, so its lang is set here.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

/** `t("Delete {name}?", { name })`: translates and fills `{placeholders}`. */
export function useT() {
  const dictionary = dictionaries[useLocale()];
  return (key: string, vars?: Record<string, string | number>) =>
    (dictionary[key] ?? key).replace(/\{\w+\}/gu, (placeholder) =>
      String(vars?.[placeholder.slice(1, -1)] ?? placeholder)
    );
}

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

/** Remembers the choice for a year; the server reads it on the next render. */
export function setLocaleCookie(locale: Locale) {
  return cookieStore.set({
    name: "locale",
    value: locale,
    path: "/",
    expires: Date.now() + YEAR_MS,
    sameSite: "lax",
  });
}

/** `useT` for server components: `<T>Loading…</T>`. */
export function T({ children }: { children: string }) {
  return useT()(children);
}
