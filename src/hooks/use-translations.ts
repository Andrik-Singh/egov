"use client";

import { useParams } from "next/navigation";
import { locales, defaultLocale, type Locale } from "@/lib/constants";
const messageCache = new Map<Locale, Record<string, string>>();

async function loadMessages(locale: Locale): Promise<Record<string, string>> {
  if (messageCache.has(locale)) {
    return messageCache.get(locale)!;
  }
  try {
    const mod = await import(`@/messages/${locale}.json`);
    const messages = mod.default || mod;
    messageCache.set(locale, messages);
    return messages;
  } catch {
    return {};
  }
}

export function useTranslations() {
  const params = useParams<{ locale: Locale }>();
  const locale = (params?.locale as Locale) || defaultLocale;
  return {
    locale,
    t: (key: string): string => {
      return key;
    },
  };
}

export { type Locale, locales, defaultLocale };
