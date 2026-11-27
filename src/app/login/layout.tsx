import "../globals.css";
import { Suspense } from "react";
import { TranslationProvider } from "@/components/providers/translation-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { getLocaleData } from "@/components/locale-initializer";
import { defaultLocale } from "@/lib/constants";
import { getRoles, getSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";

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

export default async function LoginLayout({ children }: RootLayoutProps) {
  let redirectPath: string | null = null;

  try {
    const session = await getSession();
    if (session?.user) {
      const role = await getRoles(session.user.id);
      redirectPath = `/${role}`;
    }
  } catch (e) {
    console.error(e);
  }

  if (redirectPath) {
    redirect(redirectPath);
  }
  return (
    <html lang={defaultLocale} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <Suspense
          fallback={
            <TranslationProvider locale={defaultLocale} messages={{}}>
              <QueryProvider>{children}</QueryProvider>
            </TranslationProvider>
          }
        >
          <LocaleInitializerWrapper>{children}</LocaleInitializerWrapper>
        </Suspense>
      </body>
    </html>
  );
}
