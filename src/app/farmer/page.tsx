import Link from "next/link";
import {
  ChevronRight,
  Microscope,
  Sprout,
  AlertTriangle,
  Clock3,
  Send,
} from "lucide-react";

import { getServerLocaleMessage } from "@/components/locale-initializer";
import { getCrops, getDisease } from "@/server/services/references";
import { getYourReportList } from "@/server/services/report";

type Status =
  | "submitted"
  | "under_review"
  | "sample_requested"
  | "resolved"
  | "closed";

type ReportFilter = "all" | "action" | "progress" | "resolved";

const ROUTES = {
  allReports: "/reports",
  report: (id: number) => `/reports/${id}`,
  allCrops: "/refernce/crops",
  crop: (id: number) => `/crops/${id}`,
  allDiseases: "/diseases",
  disease: (id: number) => `/diseases/${id}`,
};

const STAGES: Status[] = [
  "submitted",
  "under_review",
  "sample_requested",
  "resolved",
];

const STATUS_STYLE: Record<
  Status,
  {
    bar: string;
    text: string;
    icon: typeof Send;
  }
> = {
  submitted: {
    bar: "bg-primary",
    text: "text-primary",
    icon: Send,
  },
  under_review: {
    bar: "bg-emerald-700",
    text: "text-emerald-700 dark:text-emerald-400",
    icon: Clock3,
  },
  sample_requested: {
    bar: "bg-amber-600",
    text: "text-amber-700 dark:text-amber-400",
    icon: AlertTriangle,
  },
  resolved: {
    bar: "bg-emerald-600",
    text: "text-emerald-700 dark:text-emerald-400",
    icon: Send,
  },
  closed: {
    bar: "bg-muted-foreground/40",
    text: "text-muted-foreground",
    icon: Send,
  },
};

function getFilter(status: Status): ReportFilter {
  if (status === "sample_requested") return "action";
  if (status === "submitted" || status === "under_review") {
    return "progress";
  }
  return "resolved";
}

function matchesFilter(status: Status, filter: ReportFilter) {
  if (filter === "all") return true;
  return getFilter(status) === filter;
}

function StatusRail({
  status,
  label,
}: {
  status: Status;
  label: string;
}) {
  const reached = STAGES.indexOf(status);
  const style = STATUS_STYLE[status];
  const Icon = style.icon;

  return (
    <div className="mt-2.5">
      <div
        className="flex gap-1"
        role="img"
        aria-label={`${label}, step ${reached + 1} of 4`}
      >
        {STAGES.map((stage, index) => (
          <span
            key={stage}
            className={`h-1 flex-1 rounded-full ${
              index <= reached ? style.bar : "bg-border"
            }`}
          />
        ))}
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-2">
        <p className={`flex min-w-0 items-center gap-1 text-xs ${style.text}`}>
          <Icon className="size-3 shrink-0" />
          <span className="truncate">{label}</span>
        </p>

        <span className="shrink-0 text-xs text-muted-foreground">
          Step {reached + 1} of 4
        </span>
      </div>
    </div>
  );
}

function ReportCard({
  report,
  t,
}: {
  report: Awaited<ReturnType<typeof getYourReportList>>["data"][number];
  t: (key: string) => string;
}) {
  return (
    <li>
      <Link
        href={ROUTES.report(report.reportId)}
        className="group block rounded-xl border bg-card p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold">
              {report.cropNameEn}
              <span className="ml-2 font-normal text-muted-foreground">
                {report.cropNameNe}
              </span>
            </h3>

            <p className="mt-1 text-xs text-muted-foreground">
              #{report.reportId}
            </p>
          </div>

          <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </div>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {report.symptomsText}
        </p>

        <StatusRail
          status={report.status}
          label={t(`reports.status.${report.status}`)}
        />
      </Link>
    </li>
  );
}

function DiseaseCard({
  disease,
  t,
}: {
  disease: Awaited<ReturnType<typeof getDisease>>[number];
  t: (key: string) => string;
}) {
  return (
    <li>
      <Link
        href={ROUTES.disease(disease.id)}
        className="group flex items-start gap-3 rounded-xl border bg-card p-3 transition-colors hover:border-primary/40 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
          <Microscope className="size-4 text-amber-600" />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold">
            {disease.nameEn}
          </h3>

          <p className="text-xs text-muted-foreground">
            {disease.nameNe}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            {t(`myHome.pathogen.${disease.pathogenType}`)}
          </p>

          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {disease.symptoms || t("myHome.noSymptoms")}
          </p>
        </div>

        <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </Link>
    </li>
  );
}

export default async function MyHomePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ status }, t, report, crops, diseases] = await Promise.all([
    searchParams,
    getServerLocaleMessage(),
    getYourReportList(),
    getCrops(),
    getDisease(),
  ]);

  const validFilters: ReportFilter[] = [
    "all",
    "action",
    "progress",
    "resolved",
  ];

  const filter: ReportFilter = validFilters.includes(
    status as ReportFilter,
  )
    ? (status as ReportFilter)
    : "all";

  const allReports = report.data;
  const recentReports = allReports.slice(0, 3);

  const allActiveCrops = crops.filter((crop) => crop.isActive);
  const allActiveDiseases = diseases.filter(
    (disease) => disease.isActive,
  );

  const activeCrops = allActiveCrops.slice(0, 6);
  const activeDiseases = allActiveDiseases.slice(0, 3);

  const counts = {
    all: report.total,
    action: allReports.filter((r) =>
      matchesFilter(r.status, "action"),
    ).length,
    progress: allReports.filter((r) =>
      matchesFilter(r.status, "progress"),
    ).length,
    resolved: allReports.filter((r) =>
      matchesFilter(r.status, "resolved"),
    ).length,
  };

  const filteredReports = recentReports.filter((r) =>
    matchesFilter(r.status, filter),
  );

  const filters: {
    value: ReportFilter;
    label: string;
  }[] = [
    { value: "all", label: t("myHome.filterAll") },
    { value: "action", label: t("myHome.filterAction") },
    { value: "progress", label: t("myHome.filterProgress") },
    { value: "resolved", label: t("myHome.filterResolved") },
  ];

  return (
    <main className="mx-auto w-[95%] max-w-7xl pb-28 pt-6 md:w-[90%] xl:w-[80%]">
      {/* Page heading */}
      <header className="border-b pb-5">
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          {t("myHome.title")}
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          {t("myHome.subtitle")}
        </p>
      </header>

      {/* Reports + disease reference */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-6">
        {/* Recent reports */}
        <section className="mt-6" aria-labelledby="recent-heading">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 id="recent-heading" className="text-base font-semibold">
              {t("myHome.recent")}
            </h2>

            <Link
              href={ROUTES.allReports}
              className="text-xs font-medium text-primary hover:underline"
            >
              {t("viewAll")} ({report.total})
            </Link>
          </div>
          <nav
            aria-label={t("myHome.reportFilters")}
            className="mb-3 grid grid-cols-4 rounded-xl border bg-card p-1"
          >
            {filters.map((item) => {
              const selected = filter === item.value;

              return (
                <Link
                  key={item.value}
                  href={
                    item.value === "all"
                      ? "/farmer"
                      : `/farmer?status=${item.value}`
                  }
                  aria-current={selected ? "page" : undefined}
                  className={`rounded-lg px-1.5 py-2 text-center text-xs transition-colors ${
                    selected
                      ? "bg-primary font-semibold text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {t(item.label)} ({counts[item.value]})
                </Link>
              );
            })}
          </nav>

          {filteredReports.length === 0 ? (
            <div className="rounded-xl border bg-card px-4 py-8 text-center">
              <p className="text-sm font-medium">
                {t("reports.noReports")}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("myHome.emptyBody")}
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredReports.map((r) => (
                <ReportCard key={r.reportId} report={r} t={t} />
              ))}
            </ul>
          )}
        </section>

        {/* Disease reference */}
        {activeDiseases.length > 0 && (
          <section className="mt-6" aria-labelledby="diseases-heading">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 id="diseases-heading" className="text-base font-semibold">
                {t("myHome.diseases")}
              </h2>

              <Link
                href={ROUTES.allDiseases}
                className="text-xs font-medium text-primary hover:underline"
              >
                {t("viewAll")} ({allActiveDiseases.length})
              </Link>
            </div>

            <ul className="space-y-2.5">
              {activeDiseases.map((disease) => (
                <DiseaseCard
                  key={disease.id}
                  disease={disease}
                  t={t}
                />
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Active crops */}
      {activeCrops.length > 0 && (
        <section className="mt-10" aria-labelledby="crops-heading">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 id="crops-heading" className="text-base font-semibold">
              {t("myHome.crops")}
            </h2>

            <Link
              href={ROUTES.allCrops}
              className="text-xs font-medium text-primary hover:underline"
            >
              {allActiveCrops.length} {t("myHome.cropCount")}
            </Link>
          </div>

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {activeCrops.map((crop) => {
              const photo = crop.photos?.split(",")[0]?.trim();

              return (
                <li key={crop.id} className="min-w-0">
                  <Link
                    href={ROUTES.crop(crop.id)}
                    className="group block h-full rounded-xl border bg-card p-2 transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="aspect-square overflow-hidden rounded-lg bg-muted">
                      {photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={photo}
                          alt=""
                          loading="lazy"
                          className="size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center">
                          <Sprout className="size-8 text-primary" />
                        </div>
                      )}
                    </div>

                    <h3 className="mt-2 truncate text-sm font-semibold group-hover:underline">
                      {crop.nameEn}
                    </h3>

                    <p className="truncate text-xs text-muted-foreground">
                      {crop.nameNe}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
        <div className="mx-auto w-[95%] md:w-[90%] xl:w-[80%]">
          <Link
            href="/reports/new"
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-primary-foreground transition-[filter,transform] hover:brightness-105 active:scale-[0.99] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 sm:ml-auto sm:max-w-sm"
          >
            <span className="text-sm font-semibold">
              {t("myHome.newReport")}
            </span>
          </Link>
        </div>
      </div>
    </main>
  );
}
