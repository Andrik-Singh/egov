export const locales = ["ne", "en"] as const;
export const defaultLocale = "ne" as const;

export type Locale = (typeof locales)[number];

export const localeNames: Record<Locale, string> = {
  ne: "नेपाली",
  en: "English",
};

export const localeDirections: Record<Locale, "ltr" | "rtl"> = {
  ne: "ltr",
  en: "ltr",
};
