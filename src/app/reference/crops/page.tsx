import { getCrops } from "@/server/services/references";
import { Suspense } from "react";
import { Instrument_Sans, Tiro_Devanagari_Hindi } from "next/font/google";
import { CropFilter } from "./_components/cropFilter";
import { CropCard } from "./_components/cropCard";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getLocaleData, getServerLocaleMessage } from "@/components/locale-initializer";

const display = Tiro_Devanagari_Hindi({
  subsets: ["devanagari", "latin"],
  weight: "400",
  variable: "--font-display",
});
const ui = Instrument_Sans({ subsets: ["latin"], variable: "--font-ui" });

const STATUSES = ["active", "inactive", "all"] as const;
type Status = (typeof STATUSES)[number];

export default async function CropPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; sort?: string }>;
  }) {
  const t = await getServerLocaleMessage();
  const { q = "", status: rawStatus = "active", sort = "az" } = await searchParams;
  const status: Status = (STATUSES as readonly string[]).includes(rawStatus)
    ? (rawStatus as Status)
    : "active";

  const crops = await getCrops({
    search: q,
    isActive: status,
    order: sort === "za" ? "desc" : "asc",
  });

  return (
    <main
      className={`${display.variable} ${ui.variable} min-h-screen bg-page font-[family-name:var(--font-ui)] text-ink`}
    >
      <div className="mx-auto max-w-5xl px-5 py-12">
        <Link
          href="/reference"
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-primary transition-all hover:translate-x-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        >
          <ChevronLeft className="size-4" aria-hidden />
          {t("municipalities.backToReference")}
        </Link>
        <h1 className="mb-8 font-[family-name:var(--font-display)] text-5xl">Crops</h1>

        <Suspense>
          <CropFilter />
        </Suspense>

        <p className="mb-5 mt-8 text-sm text-muted">
          {crops.length} {crops.length === 1 ? "crop" : "crops"}
        </p>

        {crops.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {crops.map((crop) => (
              <li key={crop.id}>
                <CropCard crop={crop} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed border-line bg-white p-8">
            No crops match. Try another spelling or switch to All.
          </p>
        )}
      </div>
    </main>
  );
}
