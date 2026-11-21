"use client";

import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ScientistReportsTable } from "./_components/scientist-reports-table";
import { ScientistFilters } from "./_components/scientist-filters";
import { EmptyState } from "@/components/shared/empty-state";
import { useReports } from "@/features/reports/hooks/use-reports";
import { useTranslations } from "@/components/providers/translation-provider";

function ScientistReportsContent() {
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
        title={t("reports.noReportsToReview") || "No reports to review"}
        description={
          t("reports.noReportsToReviewDesc") ||
          "All caught up! No pending reports at the moment."
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <ScientistFilters onFiltersChange={refetch} />
      <ScientistReportsTable reports={reports} onStatusChange={refetch} />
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

export default function ScientistReportsPage() {
  const { t } = useTranslations();

  return (
    <div className="container mx-auto py-6 px-4 max-w-6xl">
      <PageHeader
        title={t("dashboard.reportsToReview") || "Reports to Review"}
        description={
          t("dashboard.reportsToReviewDesc") ||
          "Review and triage submitted disease reports"
        }
      />
      <Suspense fallback={<div>Loading...</div>}>
        <ScientistReportsContent />
      </Suspense>
    </div>
  );
}
