"use client";

import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ReportsTable } from "./_components/reports-table";
import { ReportFilters } from "./_components/report-filters";
import { EmptyState } from "@/components/shared/empty-state";
import { useReports } from "@/features/reports/hooks/use-reports";
import { useTranslations } from "@/components/providers/translation-provider";

function ReportsListContent() {
  const { t } = useTranslations();
  const { reports, total, isLoading, page, pageSize, refetch } = useReports({
    page: 1,
    pageSize: 20,
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-20 animate-pulse bg-muted rounded-lg" />
        ))}
      </div>
    );
  }

  if (reports.length === 0) {
    return (
      <EmptyState
        icon="file-text"
        title={t("reports.noReports") || "No reports yet"}
        description={
          t("reports.noReportsDesc") ||
          "Submit your first disease report to get started"
        }
        action={{
          label: t("reports.new"),
          href: "/reports/new",
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <ReportFilters onFiltersChange={refetch} />
      <ReportsTable reports={reports} />
      {total > pageSize && (
        <div className="flex justify-center gap-2">
          <span className="flex items-center px-4 text-sm text-muted-foreground">
            Page {page} of {Math.ceil(total / pageSize)}
          </span>
        </div>
      )}
    </div>
  );
}

export default function MyReportsPage() {
  const { t } = useTranslations();

  return (
    <div className="container mx-auto py-6 px-4 max-w-6xl">
      <PageHeader
        title={t("dashboard.myReports")}
        description={
          t("reports.myReportsDesc") ||
          "View and manage your submitted disease reports"
        }
      />
      <Suspense fallback={<div>Loading...</div>}>
        <ReportsListContent />
      </Suspense>
    </div>
  );
}
