import { Suspense } from "react";
import { Instrument_Sans, Noto_Sans_Devanagari, Tiro_Devanagari_Hindi } from "next/font/google";
import { MunicipalityFilter } from "./_components/municipalityFilter";
import { MUNI_TYPES, MuniType } from "@/types/municipalty";
import { getMunicipalities } from "@/server/services/references";
import { MunicipalityCard } from "./_components/municipalityCard";
import { ChevronLeft} from "lucide-react";
import Link from "next/link";
import { getLocaleData, getServerLocaleMessage } from "@/components/locale-initializer";

const display = Tiro_Devanagari_Hindi({
  subsets: ["devanagari", "latin"],
  weight: "400",
  variable: "--font-display",
});
const ui = Instrument_Sans({ subsets: ["latin"], variable: "--font-ui" });
const uiNe = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-ui-ne" });
export type MunicipalityFilters = {
  q?: string;
  type?: MuniType;
  sort?: "az" | "za";
  districtId?: number;
};

export function parseMunicipalityFilters(sp: {
  q?: string;
  type?: string;
  sort?: string;
  district?: string;
}): MunicipalityFilters {
  const districtId = Number(sp.district);
  return {
    q: sp.q?.trim().slice(0, 80) || undefined,
    type: MUNI_TYPES.find((t) => t === sp.type),
    sort: sp.sort === "za" ? "za" : "az",
    districtId: sp.district && Number.isInteger(districtId) ? districtId : undefined,
  };
}
export default async function MunicipalitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string; sort?: string; district?: string }>;
}) {
  const [{ locale }, t] = await Promise.all([getLocaleData(), getServerLocaleMessage()]);
  const list = await getMunicipalities(parseMunicipalityFilters(await searchParams));

  const n = new Intl.NumberFormat(locale === "ne" ? "ne-NP" : "en-US").format(list.length);
  const count = t(list.length === 1 ? "municipalities.count.one" : "municipalities.count.other", { n });

  return (
    <main
      lang={locale}
      className={`${display.variable} ${ui.variable} ${uiNe.variable} min-h-screen bg-page text-ink [font-family:var(--font-ui),var(--font-ui-ne),sans-serif]`}
    >
      <div className="mx-auto max-w-5xl px-5 py-12">
        <Link
          href="/reference"
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-primary transition-all hover:translate-x-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        >
          <ChevronLeft className="size-4" aria-hidden />
          {t("municipalities.backToReference")}
        </Link>

        <header className="mb-8 flex items-baseline justify-between gap-4 border-b border-line pb-4">
          <h1 className="font-[family-name:var(--font-display)] text-5xl leading-[1.2]">
            {t("admin.municipalities")}
          </h1>
          <p className="shrink-0 text-sm tabular-nums text-muted">{count}</p>
        </header>

        <Suspense>
          <MunicipalityFilter />
        </Suspense>

        {list.length ? (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((m) => (
              <li key={m.id}>
                <MunicipalityCard municipality={m} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-8 rounded-lg border border-dashed border-line bg-white p-8 leading-relaxed">
            {t("municipalities.empty")}
          </p>
        )}
      </div>
    </main>
  );
}
