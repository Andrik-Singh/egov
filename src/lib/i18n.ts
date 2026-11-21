import { cookies } from "next/headers";
import {
  defaultLocale,
  locales,
  localeNames,
  type Locale,
} from "@/lib/constants";

export type { Locale };
export { locales, defaultLocale, localeNames };

export async function getCookieLocale(): Promise<Locale> {
  try {
    const value = (await cookies()).get("locale")?.value;
    if (value && locales.includes(value as Locale)) return value as Locale;
  } catch {}
  return defaultLocale;
}

export async function loadMessages(
  locale: Locale,
): Promise<Record<string, unknown>> {
  const valid = locales.includes(locale) ? locale : defaultLocale;
  try {
    return (await import(`@/messages/${valid}.json`)).default;
  } catch (err) {
    console.error(`Failed to load messages for "${valid}"`, err);
    if (valid !== defaultLocale) {
      try {
        return (await import(`@/messages/${defaultLocale}.json`)).default;
      } catch {
        /* fall through */
      }
    }
    return {};
  }
}
