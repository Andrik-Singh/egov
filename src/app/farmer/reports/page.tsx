import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { getYourReportList, listReports } from "@/server/services/report";
import { getServerLocaleMessage } from "@/components/locale-initializer";
import { ReportFilters } from "../../reports/_components/report-filters";
import { ReportsGroupedList } from "../../reports/_components/reports-grouped-list";
import { ReportsPagination } from "../../reports/_components/reports-pagination";
import { getCrops, getDistricts } from "@/server/services/references";
import { ReportListItem, ReportListResult } from "@/server/validators/report-form-schema";

const PAGE_SIZE = 12;
const STATUSES = [
  "submitted",
  "under_review",
  "sample_requested",
  "resolved",
  "closed",
] as const;

type SearchParams = Record<string, string | string[] | undefined>;
type T = (str: string) => string;

const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

const toDate = (v: string | undefined, endOfDay = false) => {
  if (!v) return undefined;
  const d = new Date(endOfDay ? `${v}T23:59:59.999` : v);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

function parseSearchParams(sp: SearchParams) {
  const status = first(sp.status);
  return {
    page: Math.max(1, Number(first(sp.page)) || 1),
    cropId: Number(first(sp.cropId)) || undefined,
    districtId: Number(first(sp.districtId)) || undefined,
    status: STATUSES.find((s) => s === status),
    from: toDate(first(sp.from)),
    to: toDate(first(sp.to), true),
  };
}

async function ReportsListContent({
  t,
  query,
  result
}: {
  t: T;
  query: {[key:string]:any};
  result:ReportListResult
}) {
  if (result.data.length === 0) {
    const filtered = Boolean(
      query.cropId || query.districtId || query.status || query.from || query.to,
    );
    return (
      <EmptyState
        icon="file-text"
        title={filtered ? t("reports.noMatches") : t("reports.noReports")}
        description={
          filtered ? t("reports.noMatchesDesc") : t("reports.noReportsDesc")
        }
        action={
          filtered ? undefined : { label: t("reports.new"), href: "/reports/new" }
        }
      />
    );
  }
  const params: Record<string, string> = {};
  for (const key of ["cropId", "districtId", "status", "from", "to"]) {
    const v = first(query[key]);
    if (v) params[key] = v;
  }

  return (
    <div className="space-y-6">
      <ReportsGroupedList reports={result.data} />
      <ReportsPagination
        page={result.page}
        totalPages={result.totalPages}
        total={result.total}
        params={params}
      />
    </div>
  );
}

export default async function MyReportsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
  }) {
  const sp = await searchParams;
  const query = parseSearchParams(sp);
  const [t,result,crops] = await Promise.all([getServerLocaleMessage(),getYourReportList({...query, pageSize: PAGE_SIZE }),getCrops()]);
  const cropOptions = crops.map((c) => ({
    value: c.id,
    label:`${c.nameEn}(${c.nameNe})`
  }))
  return (
    <div className="container mx-auto max-w-6xl space-y-6 px-4 py-6">
      <PageHeader
        title={t("dashboard.myReports")}
        description={t("reports.myReportsDesc")}
      />
      <Suspense fallback={null}>
        <ReportFilters cropOptions={cropOptions} districtOptions={null}/>
      </Suspense>
      <Suspense
        key={JSON.stringify(sp)}
        fallback={<div className="text-sm text-muted-foreground">Loading...</div>}
      >
        <ReportsListContent t={t} query={query} result={result}/>
      </Suspense>
    </div>
  );
}
