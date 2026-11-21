"use client";

import Link from "next/link";
import { format } from "date-fns";
import { Eye, MoreHorizontal } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ReportStatusBadge } from "@/features/reports/components/report-status-badge";
import { useTranslations } from "@/components/providers/translation-provider";
import type { Report } from "@/features/reports/hooks/use-reports";

interface ReportsTableProps {
  reports: Report[];
}

export function ReportsTable({ reports }: ReportsTableProps) {
  const { t, locale } = useTranslations();

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[100px]">{t("reports.code")}</TableHead>
            <TableHead>{t("reports.crop")}</TableHead>
            <TableHead className="w-[140px]">
              {t("reports.observedOn")}
            </TableHead>
            <TableHead className="w-[140px]">{t("reports.status")}</TableHead>
            <TableHead className="w-[100px] text-right">
              {t("common.action")}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reports.map((report) => (
            <TableRow key={report.id} className="hover:bg-muted/50">
              <TableCell className="font-mono text-sm">
                <Link
                  href={`/my/reports/${report.id}`}
                  className="hover:underline"
                >
                  {report.reportCode}
                </Link>
              </TableCell>
              <TableCell>
                <div>
                  <p className="font-medium">
                    {locale === "ne"
                      ? report.crop?.nameNe
                      : report.crop?.nameEn}{" "}
                    || "Unknown"
                  </p>
                  {report.suspectedDiseaseId && (
                    <p className="text-xs text-muted-foreground">
                      {t("reports.suspected") || "Suspected:"}{" "}
                      {report.suspectedDiseaseId}
                    </p>
                  )}
                </div>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {format(
                  new Date(report.observedOn),
                  locale === "ne" ? "dd/MM/yyyy" : "MMM dd, yyyy",
                )}
              </TableCell>
              <TableCell>
                <ReportStatusBadge status={report.status} />
              </TableCell>
              <TableCell className="text-right">
                <Link
                  href={`/my/reports/${report.id}`}
                  className="text-primary hover:underline text-sm"
                >
                  <Eye className="h-4 w-4 inline mr-1" />
                  {t("common.view")}
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
