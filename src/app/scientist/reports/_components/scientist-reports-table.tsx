"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  Eye,
  MoreHorizontal,
  AlertTriangle,
  CheckCircle,
  XCircle,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ReportStatusBadge } from "@/features/reports/components/report-status-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslations } from "@/components/providers/translation-provider";
import type { Report } from "@/features/reports/hooks/use-reports";
import { toast } from "sonner";

const STATUS_TRANSITIONS: Record<string, string[]> = {
  submitted: ["under_review"],
  under_review: ["sample_requested", "resolved", "closed"],
  sample_requested: ["resolved", "closed"],
  resolved: ["closed"],
  closed: [],
};

interface ScientistReportsTableProps {
  reports: Report[];
  onStatusChange: () => void;
}

export function ScientistReportsTable({
  reports,
  onStatusChange,
}: ScientistReportsTableProps) {
  const { t, locale } = useTranslations();
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const allowedTransitions = (status: string) =>
    STATUS_TRANSITIONS[status] || [];

  const handleStatusUpdate = async (reportId: number, newStatus: string) => {
    setUpdatingId(reportId);
    try {
      const response = await fetch(`/api/reports/${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || "Failed to update status");
      }

      toast.success(
        t("reports.statusUpdated") || "Status updated successfully",
      );
      onStatusChange();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update status",
      );
    } finally {
      setUpdatingId(null);
    }
  };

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
            <TableHead className="w-[180px]">{t("reports.action")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reports.map((report) => {
            const transitions = allowedTransitions(report.status);
            const isFinal = transitions.length === 0;
            const isUpdating = updatingId === report.id;

            return (
              <TableRow key={report.id} className="hover:bg-muted/50">
                <TableCell className="font-mono text-sm">
                  <Link
                    href={`/scientist/reports/${report.id}`}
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
                    {report.districtId && (
                      <p className="text-xs text-muted-foreground">
                        District: {report.districtId}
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
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/scientist/reports/${report.id}`}
                      className="text-primary hover:underline text-sm"
                    >
                      <Eye className="h-4 w-4 inline mr-1" />
                      {t("common.view")}
                    </Link>
                    {!isFinal && (
                      <Select
                        value={report.status}
                        onValueChange={(newStatus) =>
                          handleStatusUpdate(report.id, newStatus)
                        }
                        disabled={isUpdating}
                      >
                        <SelectTrigger className="w-[160px]">
                          <SelectValue
                            placeholder={
                              t("reports.changeStatus") || "Change status"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {transitions.map((status) => (
                            <SelectItem key={status} value={status}>
                              {t(`reports.status.${status}`) || status}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    {isFinal && (
                      <Badge variant="secondary" className="text-xs">
                        {t("reports.finalStatus") || "Final"}
                      </Badge>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
