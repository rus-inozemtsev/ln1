import { cookies, headers } from "next/headers";
import type { Locale } from "@/lib/locales";
import { locales } from "@/lib/locales";

/** The saved `locale` cookie, else Russian for a Russian browser, else English. */
export async function getLocale(): Promise<Locale> {
  const saved = (await cookies()).get("locale")?.value;
  if (saved && saved in locales) {
    return saved as Locale;
  }
  return (await headers()).get("accept-language")?.startsWith("ru")
    ? "ru"
    : "en";
}
