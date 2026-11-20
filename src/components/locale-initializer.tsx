"use server";

import { cookies } from "next/headers";
import { loadMessages } from "@/lib/i18n";
import { defaultLocale, type Locale } from "@/lib/constants";

export async function getLocaleData(): Promise<{
  locale: Locale;
  messages: Record<string, unknown>;
}> {
  try {
    const cookieStore = await cookies();
    const value = cookieStore.get("locale")?.value;
    const locale = (value && ["ne", "en"].includes(value)) ? value : defaultLocale;
    const messages = await loadMessages(locale as Locale);
    return { locale: locale as Locale, messages };
  } catch {
    const messages = await loadMessages(defaultLocale);
    return { locale: defaultLocale, messages };
  }
}