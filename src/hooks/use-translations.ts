"use client";

import { useParams } from "next/navigation";
import { locales, defaultLocale, type Locale } from "@/lib/constants";

// Client-side message cache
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

  // We'll load messages synchronously from a context or use a pre-loaded approach
  // For now, return a function that will be filled by a provider
  return {
    locale,
    t: (key: string): string => {
      // This will be overridden by the TranslationProvider
      return key;
    },
  };
}

export { type Locale, locales, defaultLocale };
