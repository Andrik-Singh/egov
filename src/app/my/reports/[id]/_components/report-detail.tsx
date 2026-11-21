"use client";

import { format } from "date-fns";
import {
  MapPin,
  Calendar,
  Image,
  AlertTriangle,
  Eye,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ReportStatusBadge } from "@/features/reports/components/report-status-badge";
import { useTranslations } from "@/components/providers/translation-provider";
import type { Report } from "@/features/reports/hooks/use-reports";

interface ReportDetailProps {
  report: Report;
}

export function ReportDetail({ report }: ReportDetailProps) {
  const { t, locale } = useTranslations();

  const getStatusLabel = (status: string) => {
    const labelsNe: Record<string, string> = {
      submitted: "पेश गरिएको",
      under_review: "समीक्षाधीन",
      sample_requested: "नमूना अनुरोध",
      resolved: "समाधान गरिएको",
      closed: "बन्द गरिएको",
    };
    const labelsEn: Record<string, string> = {
      submitted: "Submitted",
      under_review: "Under Review",
      sample_requested: "Sample Requested",
      resolved: "Resolved",
      closed: "Closed",
    };
    return locale === "ne"
      ? labelsNe[status] || status
      : labelsEn[status] || status;
  };

  const getSeverityLabel = (severity: string) => {
    const labelsNe: Record<string, string> = {
      low: "कम",
      moderate: "मध्यम",
      high: "उच्च",
      unknown: "अज्ञात",
    };
    const labelsEn: Record<string, string> = {
      low: "Low",
      moderate: "Moderate",
      high: "High",
      unknown: "Unknown",
    };
    return locale === "ne"
      ? labelsNe[severity] || severity
      : labelsEn[severity] || severity;
  };

  const getChannelLabel = (channel: string) => {
    const labelsNe: Record<string, string> = {
      web: "वेब",
      sms: "SMS",
      office_assisted: "कार्यालय सहयोगमा",
    };
    const labelsEn: Record<string, string> = {
      web: "Web",
      sms: "SMS",
      office_assisted: "Office Assisted",
    };
    return locale === "ne"
      ? labelsNe[channel] || channel
      : labelsEn[channel] || channel;
  };

  return (
    <div className="space-y-6">
      {/* Header with code and status */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-sm text-muted-foreground">
                {t("reports.code")}
              </p>
              <p className="text-2xl font-bold font-mono">
                {report.reportCode}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <ReportStatusBadge status={report.status} />
              <Badge variant="secondary">
                {getChannelLabel(report.channel)}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Crop & Symptoms */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            {t("reports.cropAndSymptoms") || "Crop & Symptoms"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-sm text-muted-foreground">
                {t("reports.crop")}
              </p>
              <p className="font-medium">
                {locale === "ne" ? report.crop?.nameNe : report.crop?.nameEn} ||
                "Unknown"
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">
                {t("reports.severity")}
              </p>
              <Badge variant="outline">
                {getSeverityLabel(report.severity)}
              </Badge>
            </div>
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-1">
              {t("reports.symptoms")}
            </p>
            <p className="whitespace-pre-wrap">{report.symptomsText}</p>
          </div>
          {report.resolutionNote && (
            <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">
                {t("reports.resolutionNote") || "Resolution Note"}
              </p>
              <p className="whitespace-pre-wrap">{report.resolutionNote}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Location */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            {t("reports.location")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="grid gap-2 md:grid-cols-3">
            <div>
              <p className="text-sm text-muted-foreground">
                {t("reports.district")}
              </p>
              <p>{report.districtId}</p>
            </div>
            {report.municipalityId && (
              <div>
                <p className="text-sm text-muted-foreground">
                  {t("reports.municipality")}
                </p>
                <p>{report.municipalityId}</p>
              </div>
            )}
            {report.wardNo && (
              <div>
                <p className="text-sm text-muted-foreground">
                  {t("reports.ward")}
                </p>
                <p>{report.wardNo}</p>
              </div>
            )}
          </div>
          {(report.latitude || report.longitude) && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span>
                {t("reports.latitude")}: {report.latitude},{" "}
                {t("reports.longitude")}: {report.longitude}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dates */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            {t("reports.dates") || "Dates"}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div>
            <p className="text-sm text-muted-foreground">
              {t("reports.observedOn")}
            </p>
            <p>
              {format(
                new Date(report.observedOn),
                locale === "ne" ? "dd/MM/yyyy" : "MMM dd, yyyy",
              )}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">
              {t("reports.submittedOn") || "Submitted On"}
            </p>
            <p>
              {format(
                new Date(report.createdAt),
                locale === "ne" ? "dd/MM/yyyy HH:mm" : "MMM dd, yyyy HH:mm",
              )}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">
              {t("reports.lastUpdated") || "Last Updated"}
            </p>
            <p>
              {format(
                new Date(report.updatedAt),
                locale === "ne" ? "dd/MM/yyyy HH:mm" : "MMM dd, yyyy HH:mm",
              )}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Photos */}
      {report.photos && report.photos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Image className="h-5 w-5" />
              {t("reports.photos")} ({report.photos.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {report.photos.map((photo, index) => (
                <div
                  key={photo.id}
                  className="relative aspect-square rounded-lg overflow-hidden border"
                >
                  <img
                    src={`/api/reports/${report.id}/photos/${photo.id}`}
                    alt={`${t("reports.photo")} ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {photo.caption && (
                    <div className="absolute bottom-0 left-0 right-0 p-2 bg-black/70 text-white text-xs">
                      {photo.caption}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Status Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>
            {t("reports.statusTimeline") || "Status Timeline"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                <span className="text-primary-foreground text-xs font-bold">
                  1
                </span>
              </div>
              <div className="flex-1 pt-1">
                <p className="font-medium">
                  {t("reports.status.submitted") || "Submitted"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {format(
                    new Date(report.createdAt),
                    locale === "ne" ? "dd/MM/yyyy HH:mm" : "MMM dd, yyyy HH:mm",
                  )}
                </p>
              </div>
            </div>
            {report.status !== "submitted" && (
              <div className="flex items-start gap-3 ml-4 border-l-2 border-border pl-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center -ml-5">
                  <span className="text-primary-foreground text-xs font-bold">
                    2
                  </span>
                </div>
                <div className="flex-1 pt-1">
                  <p className="font-medium">{getStatusLabel(report.status)}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("reports.currentStatus") || "Current status"}
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
