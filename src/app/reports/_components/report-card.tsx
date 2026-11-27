"use client";

import Link from "next/link";
import {
  Building2,
  CalendarDays,
  Camera,
  FlaskConical,
  Globe,
  MapPin,
  MessageSquare,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTranslations } from "@/components/providers/translation-provider";
import type { listReports } from "@/server/services/report";

export type ReportListItem = Awaited<
  ReturnType<typeof listReports>
>["data"][number];

export const STATUS_STYLES: Record<ReportListItem["status"], string> = {
  submitted: "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300",
  under_review:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  sample_requested:
    "border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300",
  resolved:
    "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-300",
  closed: "border-border bg-muted text-muted-foreground",
};

const SEVERITY_STYLES: Record<ReportListItem["severity"], string> = {
  unknown: "border-border bg-muted text-muted-foreground",
  low: "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-300",
  moderate:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  high: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
};

const CHANNEL_ICONS = {
  web: Globe,
  sms: MessageSquare,
  office_assisted: Building2,
} as const;

export function ReportCard({ report }: { report: ReportListItem }) {
  const { t, locale } = useTranslations() as {
    t: (key: string) => string;
    locale?: string;
  };

  const isNepali = locale === "ne";
  const cropName =
    (isNepali ? report.cropNameNe : report.cropNameEn) ??
    report.cropNameEn ??
    report.cropNameNe ??
    "—";

  const ChannelIcon = CHANNEL_ICONS[report.channel];
  const observed = new Intl.DateTimeFormat(isNepali ? "ne-NP" : "en-US", {
    dateStyle: "medium",
  }).format(new Date(report.observedOn));

  return (
    <Link
      href={`/reports/${report.reportId}`}
      className="group block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <Card className="h-full transition-colors group-hover:border-primary/50 group-hover:bg-accent/30">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-xs text-muted-foreground">
                {report.reportCode ?? `#${report.reportId}`}
              </p>
              <CardTitle className="truncate text-base">{cropName}</CardTitle>
            </div>
            <Badge
              variant="outline"
              className={`shrink-0 ${STATUS_STYLES[report.status]}`}
            >
              {t(`reports.status.${report.status}`)}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {report.symptomsText}
          </p>

          <Badge
            variant="outline"
            className={SEVERITY_STYLES[report.severity]}
          >
            {t(`reports.severity.${report.severity}`)}
          </Badge>

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {report.districtNameEn && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                {report.districtNameEn}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
              {observed}
            </span>
          </div>
        </CardContent>

        <CardFooter className="flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Camera className="h-3.5 w-3.5" />
            {report.photoCount}
          </span>
          {report.sampleStatus && (
            <span className="flex items-center gap-1.5">
              <FlaskConical className="h-3.5 w-3.5" />
              {report.sampleStatus}
            </span>
          )}
          <span className="ml-auto flex items-center gap-1.5">
            <ChannelIcon className="h-3.5 w-3.5" />
            {t(`reports.channel.${report.channel}`)}
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
}
