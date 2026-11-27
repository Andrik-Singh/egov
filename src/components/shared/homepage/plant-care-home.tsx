"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronDown,
  CircleAlert,
  MapPin,
  Search,
  Sprout,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "@/components/providers/translation-provider";

export const alerts = [
  {
    id: "rice-blast-watch",
    title: "Rice blast watch",
    crops: ["Rice"],
    date: "Updated 25 Nov",
    summary: "Check lower leaves for diamond-shaped lesions. Avoid excess nitrogen and contact your local agriculture technician if symptoms spread.",
  },
  {
    id: "tomato-late-blight",
    title: "Late blight watch",
    crops: ["Tomato", "Potato"],
    date: "Updated 24 Nov",
    summary: "Cool, humid conditions can favor late blight. Inspect plants after fog or rain and remove affected leaves safely.",
  },
  {
    id: "general-field-check",
    title: "Field inspection reminder",
    crops: ["All"],
    date: "Updated 22 Nov",
    summary: "Inspect your crop regularly and report unusual symptoms early so local teams can follow up.",
  },
];

export const notices = [
  { id: "seasonal-guidance", date: "25 Nov 2026", title: "Seasonal crop protection guidance for farmers" },
  { id: "field-clinic", date: "21 Nov 2026", title: "Plant health field clinic registration is open" },
  { id: "reporting-service", date: "18 Nov 2026", title: "How to submit a plant health report" },
];

export const events = [
  { id: "clinic-lalitpur", month: "DEC", day: "04", title: "Plant health field clinic", location: "Godawari, Lalitpur", description: "Bring a sample or clear photos of affected plants." },
  { id: "farmer-session", month: "DEC", day: "09", title: "Recognizing common crop diseases", location: "Chitwan", description: "A practical session on early symptoms and reporting." },
];

const crops = ["Rice", "Maize", "Tomato", "Potato", "Citrus"];
const districts = ["Lalitpur", "Kathmandu", "Kavrepalanchok", "Chitwan", "Jhapa"];

const hairline = "border-[#1d2b22]/10";
const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f6b45]";
const selectClass = `h-10 w-full appearance-none rounded-[10px] border ${hairline} bg-white pl-3 pr-9 text-sm font-medium text-[#1d2b22] ${focusRing}`;

const sentenceCase = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();

export function PlantCareHome({
  signedIn,
}: {
  signedIn: boolean;
}) {
  const { t } = useTranslations();
  const [crop, setCrop] = useState("Rice");
  const [district, setDistrict] = useState("Lalitpur");

  const relevantAlerts = useMemo(
    () => alerts.filter((alert) => alert.crops.includes(crop) || alert.crops.includes("All")),
    [crop],
  );
  const featuredAlert = relevantAlerts[0];
  const moreAlerts = relevantAlerts.slice(1);

  return (
    <main className="min-h-screen bg-[#f6f8f3] font-[family-name:var(--font-mukta)] text-[#1d2b22]">
      <header className={`border-b ${hairline}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">
          <Link
            href="/"
            className={`flex items-center gap-3 rounded-[10px] ${focusRing}`}
            aria-label={t("app.name")}
          >
            <span className="flex size-10 items-center justify-center rounded-[10px] bg-[#1f6b45] text-white">
              <Sprout className="size-5" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className="text-lg font-medium">{t("app.name")}</span>
          </Link>

          <nav>
            {signedIn ? (
              <Button
                asChild
                variant="outline"
                className={`h-10 rounded-[10px] border-[#1d2b22]/10 bg-white px-4 text-sm font-medium text-[#1d2b22] hover:bg-[#edf3e9]`}
              >
                <Link href={"/dashboard"}>{t("dashboard.title")}</Link>
              </Button>
            ) : (
              <Button
                asChild
                className="h-10 rounded-[10px] bg-[#1f6b45] px-4 text-sm font-medium text-white hover:bg-[#185638]"
              >
                <Link href="/login">{t("auth.signIn")}</Link>
              </Button>
            )}
          </nav>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-10 px-5 pb-14 pt-10 md:grid-cols-[1.05fr_0.95fr] md:items-center md:px-8 md:pb-20 md:pt-16">
        <div className="max-w-2xl">
          <h1 className="max-w-xl text-4xl font-medium leading-[1.25] md:text-5xl">
            {t("headline")}
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-[#4a5a4e]">{t("intro")}</p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <Button
              asChild
              size="lg"
              className="h-auto min-h-16 justify-between rounded-[10px] bg-[#1f6b45] px-5 py-4 text-left text-base font-medium text-white hover:bg-[#185638]"
            >
              <Link href="/report">
                <span className="flex items-center gap-3">
                  <CircleAlert className="size-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  {t("report")}
                </span>
                <ArrowUpRight className="size-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className={`h-auto min-h-16 justify-between rounded-[10px] ${hairline} bg-white px-5 py-4 text-left text-base font-medium text-[#1d2b22] hover:bg-[#edf3e9]`}
            >
              <Link href="/reports/track">
                <span className="flex items-center gap-3">
                  <Search className="size-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  {t("checkReport")}
                </span>
                <ArrowUpRight className="size-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <p className="mt-4 text-sm leading-6 text-[#66756a]">{t("helper")}</p>
        </div>

        <div className={`overflow-hidden rounded-[20px] border ${hairline} bg-white`}>
          <div className="px-6 pt-6">
            <p className="text-sm leading-6 text-[#66756a]">{t("localOutlook")}</p>
            <p className="text-xl font-medium leading-8">{district}</p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="relative block">
                <span className="sr-only">{t("crop")}</span>
                <select
                  value={crop}
                  onChange={(event) => setCrop(event.target.value)}
                  className={selectClass}
                >
                  {crops.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-3 size-4 text-[#66756a]"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </label>
              <label className="relative block">
                <span className="sr-only">{t("district")}</span>
                <select
                  value={district}
                  onChange={(event) => setDistrict(event.target.value)}
                  className={selectClass}
                >
                  {districts.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-3 size-4 text-[#66756a]"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </label>
            </div>
          </div>

          <div className="m-2 mt-6 rounded-xl bg-[#1f6b45] p-6 text-white">
            <p className="text-sm leading-6 text-white/80">{t("watchFor")}</p>
            <p className="mt-1 text-2xl font-medium leading-9">
              {featuredAlert?.title ?? t("noAlert")}
            </p>
            <p className="mt-3 max-w-md text-base leading-7 text-white/90">
              {featuredAlert?.summary ?? t("noAlertText")}
            </p>
            {featuredAlert && (
              <p className="mt-4 text-sm leading-6 text-white/80">{featuredAlert.date}</p>
            )}
          </div>

          <p className="flex items-center gap-2 px-6 pb-4 pt-2 text-sm leading-6 text-[#66756a]">
            <MapPin className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            {t("sampleInfo")}
          </p>
        </div>
      </section>

      {moreAlerts.length > 0 && (
        <section className={`border-y ${hairline} bg-white`}>
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-[0.7fr_1.3fr] md:px-8 md:py-16">
            <div>
              <h2 className="text-2xl font-medium leading-9">{t("alertHeading")}</h2>
              <p className="mt-3 max-w-sm text-base leading-7 text-[#4a5a4e]">
                {t("alertDescription")}
              </p>
            </div>
            <ul className={`divide-y divide-[#1d2b22]/10 border-y ${hairline}`}>
              {moreAlerts.map((alert) => (
                <li key={alert.id} className="py-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-lg font-medium leading-7">{alert.title}</h3>
                    <span className="shrink-0 text-sm text-[#66756a]">{alert.date}</span>
                  </div>
                  <p className="mt-1 flex items-center gap-2 text-sm leading-6 text-[#4a5a4e]">
                    <span className="size-2 rounded-full bg-[#b7791f]" aria-hidden="true" />
                    {t("earlyWarning")}
                  </p>
                  <p className="mt-2 text-base leading-7 text-[#4a5a4e]">{alert.summary}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-12 md:grid-cols-2 md:px-8 md:py-16">
        <div>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-medium leading-9">{t("latestNotices")}</h2>
            <Link
              href="/notices"
              className={`rounded text-sm font-medium text-[#1f6b45] transition-colors hover:underline ${focusRing}`}
            >
              {t("viewAll")}
            </Link>
          </div>
          <div className={`mt-5 divide-y divide-[#1d2b22]/10 border-y ${hairline}`}>
            {notices.slice(0, 3).map((notice) => (
              <Link
                key={notice.id}
                href={`/notices/${notice.id}`}
                className={`group block py-4 ${focusRing}`}
              >
                <span className="block text-sm leading-6 text-[#66756a]">{notice.date}</span>
                <span className="block text-base font-medium leading-7 transition-colors group-hover:text-[#1f6b45]">
                  {notice.title}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-medium leading-9">{t("upcomingEvents")}</h2>
            <Link
              href="/events"
              className={`rounded text-sm font-medium text-[#1f6b45] transition-colors hover:underline ${focusRing}`}
            >
              {t("viewAll")}
            </Link>
          </div>
          <div className="mt-5 space-y-3">
            {events.slice(0, 2).map((event) => (
              <article
                key={event.id}
                className={`flex gap-4 rounded-2xl border ${hairline} bg-white p-4`}
              >
                <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded bg-[#1d2b22]/5">
                  <span className="text-xs leading-4 text-[#4a5a4e]">
                    {sentenceCase(event.month)}
                  </span>
                  <span className="text-xl font-medium leading-6 tabular-nums">{event.day}</span>
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-medium leading-7">{event.title}</h3>
                  <p className="flex items-center gap-2 text-sm leading-6 text-[#66756a]">
                    <MapPin className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    {event.location}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[#4a5a4e]">{event.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className={`border-t ${hairline}`}>
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-sm leading-6 text-[#4a5a4e] sm:flex-row sm:items-center sm:justify-between md:px-8">
          <p>
            <span className="font-medium text-[#1d2b22]">{t("app.name")}</span>{" "}
            <span className="text-[#66756a]">{t("footer")}</span>
          </p>
          <div className="flex gap-6">
            <Link
              href="/about"
              className={`rounded transition-colors hover:text-[#1f6b45] ${focusRing}`}
            >
              {t("about")}
            </Link>
            <Link
              href="/contact"
              className={`rounded transition-colors hover:text-[#1f6b45] ${focusRing}`}
            >
              {t("contact")}
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
