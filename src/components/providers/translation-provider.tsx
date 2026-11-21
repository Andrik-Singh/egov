"use client";

import * as React from "react";
import { locales, defaultLocale, type Locale } from "@/lib/constants";

interface TranslationContextValue {
  locale: Locale;
  t: (key: string) => string;
}

const TranslationContext = React.createContext<TranslationContextValue | null>(
  null,
);

export function useTranslations() {
  const ctx = React.useContext(TranslationContext);
  if (!ctx) {
    // Fallback for components used outside provider
    return {
      locale: defaultLocale,
      t: (key: string) => key,
    };
  }
  return ctx;
}

export function TranslationProvider({
  children,
  locale = defaultLocale,
  messages,
}: {
  children: React.ReactNode;
  locale?: Locale;
  messages?: Record<string, string>;
}) {
  const [loadedMessages, setLoadedMessages] = React.useState<
    Record<string, string>
  >(messages ?? {});
  const [currentLocale, setCurrentLocale] = React.useState<Locale>(locale);

  React.useEffect(() => {
    setCurrentLocale(locale);
    if (messages) {
      setLoadedMessages(messages);
    }
  }, [locale, messages]);

  const t = React.useCallback(
    (key: string): string => {
      return loadedMessages[key] || key;
    },
    [loadedMessages],
  );

  return (
    <TranslationContext.Provider value={{ locale: currentLocale, t }}>
      {children}
    </TranslationContext.Provider>
  );
}
