
import "./globals.css";
import { Suspense } from "react";
import { TranslationProvider } from "@/components/providers/translation-provider";
import { getLocaleData } from "@/components/locale-initializer";
import { defaultLocale } from "@/lib/constants";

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
      {children}
    </TranslationProvider>
  );
}

type RootLayoutProps = { children: React.ReactNode };

export default function RootLayout({
  children,
}: RootLayoutProps) {
  return (
    <html lang={defaultLocale} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <Suspense
          fallback={
            <TranslationProvider
              locale={defaultLocale}
              messages={{}}
            >
              {children}
            </TranslationProvider>
          }
        >
          <LocaleInitializerWrapper>
            {children}
          </LocaleInitializerWrapper>
        </Suspense>
      </body>
    </html>
  );
}
