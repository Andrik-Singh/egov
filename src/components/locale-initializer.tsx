"use server";

import { cookies } from "next/headers";
import { loadMessages } from "@/lib/i18n";
import { defaultLocale, type Locale } from "@/lib/constants";
export async function getServerLocaleMessage() {
  const { messages } = await getLocaleData();
  const dict = messages as Record<string, string>;

  return (key: string, params?: Record<string, string | number>) => {
    let text = dict[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replaceAll(`{${k}}`, String(v));
      }
    }
    return text;
  };
}
export async function setLocale(next: string) {
  if (!["ne", "en"].includes(next)) return;

  const cookieStore = await cookies();
  cookieStore.set("locale", next, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}
export async function getLocaleData(): Promise<{
  locale: Locale;
  messages: Record<string, unknown>;
}> {
  try {
    const cookieStore = await cookies();
    const value = cookieStore.get("locale")?.value;
    const locale =
      value && ["ne", "en"].includes(value) ? value : defaultLocale;
    const messages = await loadMessages(locale as Locale);
    return { locale: locale as Locale, messages };
  } catch {
    const messages = await loadMessages(defaultLocale);
    return { locale: defaultLocale, messages };
  }
}
