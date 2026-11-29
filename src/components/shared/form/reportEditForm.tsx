"use client";

import { useState } from "react";
import type { ReportDetail, UpdateReportInput } from "@/server/validators/report-form-schema";
import { toast } from "sonner";
import { SaveResult } from "@/app/reports/[id]/edit/page";

type Status = NonNullable<UpdateReportInput["status"]>;
type Severity = NonNullable<UpdateReportInput["severity"]>;

type EditField =
  | "status"
  | "severity"
  | "assignedTo"
  | "suspectedDiseaseId"
  | "resolutionNote";

type ReportEditAbility = Record<EditField, boolean>;

type DiseaseOption = {
  id: number;
  label: string;
};

type AssigneeOption = {
  id: string;
  name: string;
};

type ReportWithDisease = ReportDetail & {
  suspectedDiseaseId: number | null;
};

type Props = {
  report: ReportWithDisease;
  ability: ReportEditAbility;
  diseases: DiseaseOption[];
  assignees: AssigneeOption[];
  saveReport: (args: {
    reportId: number;
    rawData: Partial<UpdateReportInput>;
  }) => Promise<SaveResult>;
};

type Option = { value: string; label: string };

const STATUS_LABELS: Record<Status, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  sample_requested: "Sample requested",
  resolved: "Resolved",
  closed: "Closed",
};

// Dots carry meaning only: attention, done, quiet.
const STATUS_DOT: Record<Status, string> = {
  submitted: "bg-muted-foreground/50",
  under_review: "bg-amber-600",
  sample_requested: "bg-amber-600",
  resolved: "bg-emerald-700",
  closed: "bg-muted-foreground",
};

const SEVERITY_LABELS: Record<Severity, string> = {
  low: "Low",
  moderate: "Moderate",
  high: "High",
  unknown: "Unknown",
};

const SEVERITY_DOT: Record<Severity, string> = {
  low: "bg-emerald-700",
  moderate: "bg-amber-600",
  high: "bg-destructive",
  unknown: "bg-muted-foreground/50",
};

const STATUS_OPTIONS: Option[] = (Object.keys(STATUS_LABELS) as Status[]).map(
  (value) => ({ value, label: STATUS_LABELS[value] }),
);

const SEVERITY_OPTIONS: Option[] = (Object.keys(SEVERITY_LABELS) as Severity[]).map(
  (value) => ({ value, label: SEVERITY_LABELS[value] }),
);

const RESOLUTION_MAX = 2000;

const fieldClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

const linkButtonClass =
  "shrink-0 rounded-sm text-sm font-medium text-primary transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline";

// Fixed locale and zone so server and client render the same text.
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "Asia/Kathmandu",
});
const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kathmandu",
});

function formatDate(value: unknown) {
  if (!value) return "";
  const date = new Date(value as string | number | Date);
  return Number.isNaN(date.getTime()) ? String(value) : dateFormat.format(date);
}

function formatDateTime(value: unknown) {
  if (!value) return "";
  const date = new Date(value as string | number | Date);
  return Number.isNaN(date.getTime()) ? String(value) : dateTimeFormat.format(date);
}

function humanize(value: string) {
  const text = value.replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function Dot({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block size-2 shrink-0 rounded-full ${className}`}
    />
  );
}

function DetailItem({
  label,
  mono,
  children,
}: {
  label: string;
  mono?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div
        className={`text-sm font-medium ${mono ? "font-mono tabular-nums" : ""}`}
      >
        {children || "—"}
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 text-base font-medium">{children}</h2>;
}

export function ReportDetailView({
  report,
  ability,
  diseases,
  assignees,
  saveReport,
}: Props) {
  const [editing, setEditing] = useState<EditField | null>(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function startEdit(field: EditField, value: string) {
    setError(null);
    setNotice(null);
    setDraft(value);
    setEditing(field);
  }

  function cancelEdit() {
    setEditing(null);
    setDraft("");
    setError(null);
  }

  async function handleSave() {
    if (!editing) return;

    let rawData: Partial<UpdateReportInput>;

    switch (editing) {
      case "status":
        rawData = { status: draft as Status };
        break;
      case "severity":
        rawData = { severity: draft as Severity };
        break;
      case "assignedTo":
        rawData = { assignedTo: draft || null };
        break;
      case "suspectedDiseaseId":
        rawData = {
          suspectedDiseaseId: draft === "" ? null : Number(draft),
        } as Partial<UpdateReportInput>;
        break;
      case "resolutionNote":
        rawData = { resolutionNote: draft };
        break;
    }

    setSaving(true);
    setError(null);

    try {
      const result = await saveReport({ reportId: report.reportId, rawData });

      if (!result.success) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      toast.success("Changes saved");
      setEditing(null);
      setDraft("");
    } catch {
      setError("Could not save changes");
      toast.error("Could not save changes");
    } finally {
      setSaving(false);
    }
  }

  function onEditorKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape" && !saving) cancelEdit();
  }

  function editable({
    field,
    label,
    display,
    initial,
    options,
    multiline,
  }: {
    field: EditField;
    label: string;
    display: React.ReactNode;
    initial: string;
    options?: Option[];
    multiline?: boolean;
  }) {
    const isEditing = editing === field;

    return (
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">{label}</p>

        {isEditing ? (
          <div className="space-y-2">
            {multiline ? (
              <>
                <textarea
                  className={`${fieldClass} min-h-28 resize-y`}
                  maxLength={RESOLUTION_MAX}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={onEditorKeyDown}
                  disabled={saving}
                  aria-label={label}
                  autoFocus
                />
                <p className="font-mono text-xs tabular-nums text-muted-foreground">
                  {draft.length}/{RESOLUTION_MAX}
                </p>
              </>
            ) : (
              <select
                className={fieldClass}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={onEditorKeyDown}
                disabled={saving}
                aria-label={label}
                autoFocus
              >
                {options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
            <EditActions
              saving={saving}
              onSave={handleSave}
              onCancel={cancelEdit}
            />
          </div>
        ) : (
          <div
            className={`flex justify-between gap-4 ${
              multiline ? "items-start" : "min-h-9 items-center"
            }`}
          >
            <div className="min-w-0 text-sm">{display}</div>
            {ability[field] && (
              <button
                type="button"
                onClick={() => startEdit(field, initial)}
                disabled={editing !== null}
                aria-label={`Edit ${label.toLowerCase()}`}
                className={linkButtonClass}
              >
                Edit
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  const diseaseOptions: Option[] = [
    { value: "", label: "Not set" },
    ...diseases.map((disease) => ({
      value: String(disease.id),
      label: disease.label,
    })),
  ];

  const assigneeOptions: Option[] = [
    { value: "", label: "Unassigned" },
    ...assignees.map((person) => ({ value: person.id, label: person.name })),
  ];

  const currentDisease =
    report.suspectedDiseaseId == null
      ? "Not set"
      : (diseases.find((disease) => disease.id === report.suspectedDiseaseId)
          ?.label ?? `Disease #${report.suspectedDiseaseId}`);

  const statusLabel = STATUS_LABELS[report.status as Status] ?? humanize(report.status);
  const severityLabel =
    SEVERITY_LABELS[report.severity as Severity] ??
    (report.severity ? humanize(report.severity) : "Unknown");

  const hasCoordinates = report.latitude != null || report.longitude != null;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-mono text-2xl font-medium tabular-nums">
            {report.reportCode}
          </h1>
          <p className="text-sm text-muted-foreground">
            {report.cropNameEn} · {report.districtNameEn} · reported by{" "}
            {report.farmerName}
          </p>
        </div>

        <div className="flex items-center gap-2 text-sm font-medium">
          <Dot className={STATUS_DOT[report.status as Status] ?? "bg-muted-foreground/50"} />
          {statusLabel}
        </div>
      </header>

      {notice && (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      {/* Report information */}
      <section className="rounded-xl border bg-card p-5">
        <SectionTitle>Report information</SectionTitle>

        <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <DetailItem label="Farmer">{report.farmerName}</DetailItem>
          <DetailItem label="Crop">{report.cropNameEn}</DetailItem>
          <DetailItem label="Observed on">
            {formatDate(report.observedOn)}
          </DetailItem>
          <DetailItem label="District">{report.districtNameEn}</DetailItem>
          <DetailItem label="Municipality">
            {report.municipalityNameEn}
          </DetailItem>
          <DetailItem label="Ward" mono>
            {report.wardNo}
          </DetailItem>
          <DetailItem label="Submitted through">
            {humanize(report.channel)}
          </DetailItem>
          <DetailItem label="Created">
            {formatDateTime(report.createdAt)}
          </DetailItem>
          {hasCoordinates && (
            <DetailItem label="Coordinates" mono>
              {report.latitude ?? "—"}, {report.longitude ?? "—"}
            </DetailItem>
          )}
        </div>

        <div className="mt-6 border-t pt-5">
          <DetailItem label="Symptoms">
            <p className="max-w-prose whitespace-pre-wrap font-normal leading-relaxed">
              {report.symptomsText}
            </p>
          </DetailItem>
        </div>
      </section>

      {/* Photos: the farmer's own evidence, so they get the room */}
      <section className="rounded-xl border bg-card p-5">
        <SectionTitle>
          Photos{" "}
          <span className="font-mono text-sm font-normal tabular-nums text-muted-foreground">
            {report.photos.length}
          </span>
        </SectionTitle>

        {report.photos.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No photos attached to this report
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {report.photos.map((photo) => (
              <li key={photo.fileId}>
                <a
                  href={photo.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="aspect-[4/3] overflow-hidden rounded-md border bg-muted transition-colors group-hover:border-foreground/30">
                    <img
                      src={photo.url}
                      alt={photo.caption ?? "Report photo"}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  </div>
                  {photo.caption && (
                    <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                      {photo.caption}
                    </p>
                  )}
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Assessment */}
      <section className="rounded-xl border bg-card p-5">
        <SectionTitle>Assessment</SectionTitle>

        <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {editable({
            field: "status",
            label: "Status",
            initial: report.status,
            options: STATUS_OPTIONS,
            display: (
              <span className="flex items-center gap-2 font-medium">
                <Dot className={STATUS_DOT[report.status as Status] ?? "bg-muted-foreground/50"} />
                {statusLabel}
              </span>
            ),
          })}

          {editable({
            field: "severity",
            label: "Severity",
            initial: report.severity ?? "unknown",
            options: SEVERITY_OPTIONS,
            display: (
              <span className="flex items-center gap-2 font-medium">
                <Dot className={SEVERITY_DOT[report.severity as Severity] ?? "bg-muted-foreground/50"} />
                {severityLabel}
              </span>
            ),
          })}

          {editable({
            field: "suspectedDiseaseId",
            label: "Suspected disease",
            initial:
              report.suspectedDiseaseId == null
                ? ""
                : String(report.suspectedDiseaseId),
            options: diseaseOptions,
            display: (
              <span
                className={
                  report.suspectedDiseaseId == null
                    ? "text-muted-foreground"
                    : "font-medium"
                }
              >
                {currentDisease}
              </span>
            ),
          })}

          {editable({
            field: "assignedTo",
            label: "Assigned to",
            initial: report.assignedTo?.userId ?? "",
            options: assigneeOptions,
            display: (
              <span
                className={
                  report.assignedTo ? "font-medium" : "text-muted-foreground"
                }
              >
                {report.assignedTo?.name ?? "Unassigned"}
              </span>
            ),
          })}
        </div>

        <div className="mt-6 border-t pt-5">
          {editable({
            field: "resolutionNote",
            label: "Resolution note",
            initial: report.resolutionNote ?? "",
            multiline: true,
            display: report.resolutionNote ? (
              <p className="max-w-prose whitespace-pre-wrap leading-relaxed">
                {report.resolutionNote}
              </p>
            ) : (
              <p className="text-muted-foreground">No resolution note yet</p>
            ),
          })}
        </div>
      </section>

      {/* Released result: the one place with a mark of its own */}
      {report.releasedResult && (
        <section className="rounded-xl border bg-card p-5">
          <SectionTitle>Released lab result</SectionTitle>

          <div className="grid gap-5 sm:grid-cols-2">
            <DetailItem label="Identified disease">
              {report.releasedResult.diseaseNameEn}
            </DetailItem>
            <DetailItem label="Released">
              {formatDateTime(report.releasedResult.releasedAt)}
            </DetailItem>
          </div>

          <div className="mt-5 space-y-5 border-l-2 border-primary pl-4">
            <DetailItem label="Findings">
              <p className="max-w-prose whitespace-pre-wrap font-normal leading-relaxed">
                {report.releasedResult.findingText}
              </p>
            </DetailItem>
            <DetailItem label="Recommendations">
              <p className="max-w-prose whitespace-pre-wrap font-normal leading-relaxed">
                {report.releasedResult.recommendation}
              </p>
            </DetailItem>
          </div>
        </section>
      )}
    </div>
  );
}

function EditActions({
  saving,
  onSave,
  onCancel,
}: {
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onSave}
        disabled={saving}
        className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {saving ? "Saving" : "Save"}
      </button>
      <button
        type="button"
        onClick={onCancel}
        disabled={saving}
        className="rounded-md border px-3 py-1.5 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
      >
        Cancel
      </button>
    </div>
  );
}
