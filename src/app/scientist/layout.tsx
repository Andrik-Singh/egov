import { redirect } from "next/navigation";
import { Footer } from "@/components/shared/footer";
import { Header } from "@/components/shared/header";
import { getCookieLocale } from "@/lib/i18n";
import { requireAuth } from "@/lib/session";

export default async function ScientistLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requireAuth("scientist");
  } catch {
    redirect("/forbidden");
  }

  const locale = getCookieLocale();

  return (
    <div className="flex flex-col min-h-screen">
      <Header locale={locale} />
      <main className="flex-1 w-full container mx-auto px-4 py-8">
        {children}
      </main>
      <Footer />
    </div>
  );
}