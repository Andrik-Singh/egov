
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ClipboardList,
  FlaskConical,
  ImageIcon,
  MapPin,
  Microscope,
} from "lucide-react";

import { getServerLocaleMessage } from "@/components/locale-initializer";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Button,
} from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  getResultsAwaitingRelease,
  getUnreviewedReport,
} from "@/server/services/report";

import type {
  ReportListItem,
} from "@/server/validators/report-form-schema";

type BadgeVariant = React.ComponentProps<typeof Badge>["variant"];

const SEVERITY_VARIANT: Record<
  ReportListItem["severity"],
  BadgeVariant
> = {
  low: "secondary",
  moderate: "default",
  high: "destructive",
  unknown: "outline",
};

const STATUS_VARIANT: Record<
  ReportListItem["status"],
  BadgeVariant
> = {
  submitted: "secondary",
  under_review: "default",
  sample_requested: "outline",
  resolved: "secondary",
  closed: "outline",
};

const fmtDate = (value: string | Date) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));

const sentence = (value: string) =>
  value.replace(/[_-]/g, " ").replace(/^./, (c) => c.toUpperCase());

export default async function ScientistHomePage() {
  const t = await getServerLocaleMessage();

  const [review, release] = await Promise.all([
    getUnreviewedReport({}),
    getResultsAwaitingRelease({}),
  ]);

  return (
    <main className="space-y-8">
      {/* Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Microscope className="size-4" />
            Scientist Workspace
          </div>

          <h1 className="text-2xl font-bold tracking-tight">
            {t("dashboard.title")}
          </h1>

          <p className="text-sm text-muted-foreground">
            {t("dashboard.welcomeScientist")}
          </p>
        </div>

        <Button asChild variant="outline">
          <Link href="/scientist/reports">
            View all reports
            <ArrowRight className="ml-2 size-4" />
          </Link>
        </Button>
      </section>

      {/* Overview */}
      <section className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">
                Reports awaiting review
              </p>
              <p className="text-3xl font-bold tabular-nums">
                {review.total}
              </p>
              <p className="text-xs text-muted-foreground">
                Submitted reports requiring attention
              </p>
            </div>

            <div className="rounded-xl bg-primary/10 p-3">
              <ClipboardList className="size-6 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">
                Results awaiting release
              </p>
              <p className="text-3xl font-bold tabular-nums">
                {release.total}
              </p>
              <p className="text-xs text-muted-foreground">
                Reports awaiting final result release
              </p>
            </div>

            <div className="rounded-xl bg-amber-500/10 p-3">
              <FlaskConical className="size-6 text-amber-600" />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Work queues */}
      <section className="grid gap-6 lg:grid-cols-5">

        {/* Review queue */}
        <Card className="lg:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div className="space-y-1">
              <CardTitle className="text-base">
                Reports to review
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Reports waiting for scientific assessment
              </p>
            </div>

            <Badge variant="secondary">
              {review.total}
            </Badge>
          </CardHeader>

          <CardContent className="p-0">
            {review.data.length === 0 ? (
              <div className="px-5 pb-5">
                <EmptyState
                  icon="file-text"
                  title={t("dashboard.noReportsToReview")}
                  description="You're all caught up. No reports need review."
                />
              </div>
            ) : (
              <>
                <ul className="divide-y">
                  {review.data.slice(0, 6).map((report) => (
                    <li key={report.reportId}>
                      <Link
                        href={`/reports/${report.reportId}`}
                        className="flex items-start justify-between gap-3 px-5 py-4 transition-colors hover:bg-muted/50"
                      >
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold">
                              {report.reportCode ??
                                `Report #${report.reportId}`}
                            </span>

                            <Badge
                              variant={SEVERITY_VARIANT[report.severity]}
                            >
                              {sentence(report.severity)}
                            </Badge>
                          </div>

                          <p className="truncate text-sm font-medium">
                            {report.cropNameEn ?? "Unknown crop"}
                          </p>

                          <p className="line-clamp-2 text-sm text-muted-foreground">
                            {report.symptomsText}
                          </p>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span>{report.farmerName}</span>

                            {report.districtNameEn && (
                              <span className="flex items-center gap-1">
                                <MapPin className="size-3" />
                                {report.districtNameEn}
                              </span>
                            )}

                            <span className="flex items-center gap-1">
                              <CalendarDays className="size-3" />
                              {fmtDate(report.observedOn)}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 pt-1">
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <ImageIcon className="size-3.5" />
                            {report.photoCount}
                          </span>

                          <ArrowRight className="size-4 text-muted-foreground" />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>

                {review.total > 6 && (
                  <div className="border-t p-3">
                    <Button
                      asChild
                      variant="ghost"
                      className="w-full"
                    >
                      <Link href="/scientist/reports">
                        View all {review.total} reports
                        <ArrowRight className="ml-2 size-4" />
                      </Link>
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Release queue */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div className="space-y-1">
              <CardTitle className="text-base">
                Results awaiting release
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Review and release laboratory findings
              </p>
            </div>

            <Badge variant="secondary">
              {release.total}
            </Badge>
          </CardHeader>

          <CardContent className="p-0">
            {release.data.length === 0 ? (
              <div className="px-5 pb-5">
                <EmptyState
                  icon="flask-conical"
                  title={t("dashboard.noResultsAwaitingRelease")}
                  description="There are no laboratory results awaiting release."
                />
              </div>
            ) : (
              <>
                <ul className="divide-y">
                  {release.data.slice(0, 6).map((report) => (
                    <li key={report.reportId}>
                      <Link
                        href={`/reports/${report.reportId}`}
                        className="block space-y-2 px-5 py-4 transition-colors hover:bg-muted/50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold">
                            {report.reportCode ??
                              `Report #${report.reportId}`}
                          </span>

                          <Badge variant={STATUS_VARIANT[report.status]}>
                            {sentence(report.status)}
                          </Badge>
                        </div>

                        <p className="text-sm font-medium">
                          {report.cropNameEn ?? "Unknown crop"}
                        </p>

                        <p className="text-sm text-muted-foreground">
                          {report.farmerName}
                        </p>

                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <CalendarDays className="size-3" />
                          Observed {fmtDate(report.observedOn)}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>

                {release.total > 6 && (
                  <div className="border-t p-3">
                    <Button
                      asChild
                      variant="ghost"
                      className="w-full"
                    >
                      <Link href="/scientist/reports">
                        View all results
                        <ArrowRight className="ml-2 size-4" />
                      </Link>
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
