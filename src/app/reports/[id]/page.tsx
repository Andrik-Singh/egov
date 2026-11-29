import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, CalendarDays, FlaskConical, ImageOff, MapPin, Pencil, User } from "lucide-react"

import { getReport } from "@/server/services/report"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { ReportDetail } from "@/server/validators/report-form-schema"

type BadgeVariant = React.ComponentProps<typeof Badge>["variant"]

const SEVERITY_VARIANT: Record<ReportDetail["severity"], BadgeVariant> = {
  low: "secondary",
  moderate: "default",
  high: "destructive",
  unknown: "destructive",
}

const fmtDate = (v: string | Date) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(v),
  )

const sentence = (s: string) => s.replace(/[_-]/g, " ").replace(/^./, (c) => c.toUpperCase())

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params
  const id = Number(rawId)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const report: ReportDetail | null = await getReport(id)
  if (!report) notFound()

  const place = [
    report.wardNo != null ? `Ward ${report.wardNo}` : null,
    report.municipalityNameEn,
    report.districtNameEn,
  ]
    .filter(Boolean)
    .join(", ")
  const hasCoords = report.latitude != null && report.longitude != null
  const released = report.releasedResult

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/reports">
          <ArrowLeft className="size-4" />
          All reports
        </Link>
      </Button>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {report.cropNameEn ?? "Crop not recorded"}
            {report.cropNameNe && (
              <span className="ml-2 font-normal text-muted-foreground">
                {report.cropNameNe}
              </span>
            )}
          </h1>
          <p className="text-sm text-muted-foreground">
            {report.reportCode ?? `Report ${report.reportId}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={SEVERITY_VARIANT[report.severity] ?? "outline"}>
            {sentence(String(report.severity))}
          </Badge>
          <Badge variant="outline">
            {sentence(String(report.status))}
          </Badge>

          <Button variant="outline" size="sm" asChild>
            <Link href={`/reports/${report.reportId}/edit`}>
              <Pencil className="mr-2 size-4" />
              Edit report
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Symptoms</CardTitle>
              <CardDescription>
                Described by {report.farmerName} via {sentence(String(report.channel)).toLowerCase()}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line text-sm leading-relaxed">{report.symptomsText}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Photos</CardTitle>
              <CardDescription>{report.photos.length} attached</CardDescription>
            </CardHeader>
            <CardContent>
              {report.photos.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-md border border-dashed py-10 text-sm text-muted-foreground">
                  <ImageOff className="size-5" />
                  No photos were attached to this report.
                </div>
              ) : (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {report.photos.map((p: any, i: number) => (
                    <li key={p.photoId ?? p.id ?? i}>
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block overflow-hidden rounded-md border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.url}
                          alt={p.caption ?? `Photo ${i + 1} of ${report.cropNameEn ?? "crop"}`}
                          loading="lazy"
                          className="aspect-square w-full object-cover"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {released ? (
            <Alert>
              <FlaskConical className="size-4" />
              <AlertTitle>{released.diseaseNameEn ?? "Result released"}</AlertTitle>
              <AlertDescription className="space-y-3">
                {released.findingText && <p>{released.findingText}</p>}
                {released.recommendation && (
                  <p>
                    <span className="font-medium text-foreground">Recommendation: </span>
                    {released.recommendation}
                  </p>
                )}
                {released.releasedAt && (
                  <p className="text-xs">Released {fmtDate(released.releasedAt)}</p>
                )}
              </AlertDescription>
            </Alert>
          ) : (
            <Alert>
              <FlaskConical className="size-4" />
              <AlertTitle>No result yet</AlertTitle>
              <AlertDescription>
                The finding will appear here once the lab releases it.
              </AlertDescription>
            </Alert>
          )}
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <Detail icon={User} label="Farmer" value={report.farmerName} />
            <Separator />
            <Detail icon={CalendarDays} label="Observed" value={fmtDate(report.observedOn)} />
            <Detail icon={CalendarDays} label="Submitted" value={fmtDate(report.createdAt)} />
            <Separator />
            <Detail
              icon={MapPin}
              label="Location"
              value={place || "Not recorded"}
              extra={
                hasCoords && (
                  <a
                    className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                    href={`https://www.openstreetmap.org/?mlat=${report.latitude}&mlon=${report.longitude}#map=15/${report.latitude}/${report.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {report.latitude!.toFixed(4)}, {report.longitude!.toFixed(4)}
                  </a>
                )
              }
            />
            <Separator />
            <Detail icon={User} label="Assigned to" value={report.assignedTo?.name ?? "Unassigned"} />
            {report.resolutionNote && (
              <>
                <Separator />
                <div className="space-y-1">
                  <p className="text-muted-foreground">Resolution note</p>
                  <p className="leading-relaxed">{report.resolutionNote}</p>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function Detail({
  icon: Icon,
  label,
  value,
  extra,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: React.ReactNode
  extra?: React.ReactNode
}) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="space-y-0.5">
        <p className="text-muted-foreground">{label}</p>
        <p className="font-medium">{value}</p>
        {extra}
      </div>
    </div>
  )
}
