"use client";

import { Badge } from "@/components/ui/badge";
import { useTranslations } from "@/components/providers/translation-provider";
import {
  ReportCard,
  STATUS_STYLES,
  type ReportListItem,
} from "./report-card";

const STATUS_ORDER: ReportListItem["status"][] = [
  "sample_requested",
  "under_review",
  "submitted",
  "resolved",
  "closed",
];

export function ReportsGroupedList({ reports }: { reports: ReportListItem[] }) {
  const { t } = useTranslations();

  const groups = STATUS_ORDER.map((status) => ({
    status,
    items: reports.filter((r) => r.status === status),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-8">
      {groups.map(({ status, items }) => (
        <section key={status} aria-labelledby={`group-${status}`}>
          <div className="mb-3 flex items-center gap-2">
            <h2 id={`group-${status}`} className="text-lg font-semibold">
              {t(`reports.status.${status}`)}
            </h2>
            <Badge variant="outline" className={STATUS_STYLES[status]}>
              {items.length}
            </Badge>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((report) => (
              <ReportCard key={report.reportId} report={report} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
