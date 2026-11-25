import { Suspense } from "react";
import {
  Instrument_Sans,
  Noto_Sans_Devanagari,
  Tiro_Devanagari_Hindi,
} from "next/font/google";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getLocaleData, getServerLocaleMessage } from "@/components/locale-initializer";
import { parseAgriOfficeFilters, searchAgriOffices } from "@/server/services/references";
import { AgriOfficeFilter } from "./_components/officeFilter";
import { AgriOfficeCard } from "./_components/officeCard";

const display = Tiro_Devanagari_Hindi({
  subsets: ["devanagari", "latin"],
  weight: "400",
  variable: "--font-display",
});
const ui = Instrument_Sans({ subsets: ["latin"], variable: "--font-ui" });
const uiNe = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-ui-ne" });

export default async function AgriOfficesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    level?: string;
    sort?: string;
    district?: string;
    municipality?: string;
  }>;
}) {
  const [{ locale }, t, sp] = await Promise.all([
    getLocaleData(),
    getServerLocaleMessage(),
    searchParams,
  ]);
  const offices = await searchAgriOffices(parseAgriOfficeFilters(sp));

  const count = new Intl.NumberFormat(locale === "ne" ? "ne-NP" : "en-US").format(
    offices.length,
  );

  return (
    <main
      lang={locale}
      className={`${display.variable} ${ui.variable} ${uiNe.variable} min-h-screen bg-page text-ink [font-family:var(--font-ui),var(--font-ui-ne),sans-serif]`}
    >
      <div className="mx-auto max-w-5xl px-5 py-12">
        <Link
          href="/reference"
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-black transition-all hover:translate-x-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        >
          <ChevronLeft className="size-4" aria-hidden />
          {t("municipalities.backToReference")}
        </Link>

        <header className="mb-8 flex items-baseline justify-between gap-4 border-b border-line pb-4">
          <h1 className="font-[family-name:var(--font-display)] text-5xl leading-[1.2]">
            {t("agriOffices.title")}
          </h1>
          <p className="shrink-0 text-sm tabular-nums text-muted" aria-live="polite">
            {offices.length === 1
              ? t("agriOffices.countOne")
              : t("agriOffices.count", { count })}
          </p>
        </header>

        <Suspense>
          <AgriOfficeFilter />
        </Suspense>

        {offices.length ? (
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {offices.map((o) => (
              <li key={o.id}>
                <AgriOfficeCard office={o} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-8 rounded-lg border border-dashed border-line bg-white p-8 leading-relaxed">
            {t("agriOffices.empty")}
          </p>
        )}
      </div>
    </main>
  );
}
