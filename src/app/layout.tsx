import "./globals.css";
import { Suspense } from "react";
import { TranslationProvider } from "@/components/providers/translation-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { getLocaleData } from "@/components/locale-initializer";
import { defaultLocale } from "@/lib/constants";
import { Toaster } from "@/components/ui/sonner";
import { Instrument_Sans, Tiro_Devanagari_Hindi } from "next/font/google";


const display = Tiro_Devanagari_Hindi({
  subsets: ["devanagari", "latin"],
  weight: "400",
  variable: "--font-display",
});
const ui = Instrument_Sans({ subsets: ["latin"], variable: "--font-ui" });

async function LocaleInitializerWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const { locale, messages } = await getLocaleData();

  return (
    <TranslationProvider
      locale={locale}
      messages={messages as Record<string, string>}
    >
      <QueryProvider>{children}</QueryProvider>
    </TranslationProvider>
  );
}

type RootLayoutProps = { children: React.ReactNode };

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang={defaultLocale} suppressHydrationWarning>
      <body className={`min-h-full flex flex-col ${display.variable} ${ui.variable}`}>
        <Suspense
          fallback={
            <TranslationProvider locale={defaultLocale} messages={{}}>
              <QueryProvider>{children}</QueryProvider>
            </TranslationProvider>
          }
        >
          <LocaleInitializerWrapper>{children}</LocaleInitializerWrapper>
        </Suspense>
        <Toaster position="bottom-right" richColors closeButton />
      </body>
    </html>
  );
}
