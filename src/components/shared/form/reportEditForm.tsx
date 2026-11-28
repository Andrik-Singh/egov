
"use client";

import { useState } from "react";
import type { ReportDetail, UpdateReportInput } from "@/server/validators/report-form-schema";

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
  suspectedDiseaseId: number;
};

type Props = {
  report: ReportWithDisease;
  ability: ReportEditAbility;
  statusOptions: { value: Status; label: string }[];
  severityOptions: { value: Severity; label: string }[];
  diseases: DiseaseOption[];
  assignees: AssigneeOption[];
  saveReport: (args: {
    reportId: number;
    rawData: Partial<UpdateReportInput>;
  }) => Promise<{ success: true; data?: unknown }>;
};

const fieldClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

function DetailItem({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="text-sm font-medium">{children || "—"}</div>
    </div>
  );
}

export function ReportDetailView({
  report,
  ability,
  statusOptions,
  severityOptions,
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
        rawData = { suspectedDiseaseId: Number(draft) };
        break;
      case "resolutionNote":
        rawData = { resolutionNote: draft };
        break;
    }

    setSaving(true);
    setError(null);

    try {
      await saveReport({
        reportId: report.reportId,
        rawData,
      });

      setNotice("Changes saved.");
      setEditing(null);
      setDraft("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save changes.",
      );
    } finally {
      setSaving(false);
    }
  }

  function editableValue(
    field: EditField,
    value: string,
    options?: { value: string; label: string }[],
  ) {
    if (editing === field) {
      return (
        <div className="space-y-2">
          <select
            className={fieldClass}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            disabled={saving}
          >
            {options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <EditActions
            saving={saving}
            onSave={handleSave}
            onCancel={cancelEdit}
          />
        </div>
      );
    }

    return (
      <div className="flex min-h-9 items-center justify-between gap-3">
        <span>{value || "—"}</span>
        {ability[field] && (
          <button
            type="button"
            onClick={() => startEdit(field, value)}
            className="shrink-0 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Edit
          </button>
        )}
      </div>
    );
  }

  const diseaseOptions = diseases.map((disease) => ({
    value: String(disease.id),
    label: disease.label,
  }));

  const assigneeOptions = [
    { value: "", label: "Unassigned" },
    ...assignees.map((person) => ({
      value: person.id,
      label: person.name,
    })),
  ];

  const currentDisease =
    diseases.find((disease) => disease.id === report.suspectedDiseaseId)
      ?.label ?? "Unknown disease";

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">Disease report</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            {report.reportCode}
          </h1>
          <p className="text-sm text-muted-foreground">
            Submitted by {report.farmerName}
          </p>
        </div>

        <div className="rounded-md border px-3 py-2 text-sm font-medium">
          {report.status.replaceAll("_", " ")}
        </div>
      </header>

      {notice && (
        <p role="status" className="text-sm text-green-700">
          {notice}
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {/* Report information */}
      <section className="rounded-xl border bg-card p-5">
        <h2 className="mb-5 text-base font-semibold">Report information</h2>

        <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <DetailItem label="Farmer">{report.farmerName}</DetailItem>
          <DetailItem label="Crop">
            {report.cropNameEn}
          </DetailItem>
          <DetailItem label="Observed on">
            {String(report.observedOn)}
          </DetailItem>
          <DetailItem label="District">
            {report.districtNameEn}
          </DetailItem>
          <DetailItem label="Municipality">
            {report.municipalityNameEn}
          </DetailItem>
          <DetailItem label="Ward">
            {report.wardNo}
          </DetailItem>
          <DetailItem label="Submitted through">
            {report.channel.replaceAll("_", " ")}
          </DetailItem>
          <DetailItem label="Created at">
            {new Date(report.createdAt).toLocaleString()}
          </DetailItem>
        </div>

        <div className="mt-6 border-t pt-5">
          <DetailItem label="Symptoms">
            <p className="whitespace-pre-wrap font-normal">
              {report.symptomsText}
            </p>
          </DetailItem>
        </div>

        {(report.latitude != null || report.longitude != null) && (
          <div className="mt-5">
            <DetailItem label="Coordinates">
              {report.latitude}, {report.longitude}
            </DetailItem>
          </div>
        )}
      </section>

      {/* Assessment */}
      <section className="rounded-xl border bg-card p-5">
        <h2 className="mb-5 text-base font-semibold">Assessment</h2>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Status</p>
            {editableValue(
              "status",
              report.status,
              statusOptions.map((option) => ({
                value: option.value,
                label: option.label,
              })),
            )}
          </div>

          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Severity</p>
            {editableValue(
              "severity",
              report.severity,
              severityOptions.map((option) => ({
                value: option.value,
                label: option.label,
              })),
            )}
          </div>

          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Suspected disease</p>
            {editing === "suspectedDiseaseId" ? (
              <div className="space-y-2">
                <select
                  className={fieldClass}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  disabled={saving}
                >
                  {diseaseOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <EditActions
                  saving={saving}
                  onSave={handleSave}
                  onCancel={cancelEdit}
                />
              </div>
            ) : (
              <div className="flex min-h-9 items-center justify-between gap-3">
                <span>{currentDisease}</span>
                {ability.suspectedDiseaseId && (
                  <button
                    type="button"
                    onClick={() =>
                      startEdit(
                        "suspectedDiseaseId",
                        String(report.suspectedDiseaseId),
                      )
                    }
                    className="shrink-0 text-sm font-medium text-primary hover:underline"
                  >
                    Edit
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Assigned to</p>
            {editableValue(
              "assignedTo",
              report.assignedTo?.userId ?? "",
              assigneeOptions,
            )}
            {editing !== "assignedTo" && report.assignedTo && (
              <p className="text-xs text-muted-foreground">
                {report.assignedTo.name}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 border-t pt-5">
          <p className="mb-2 text-sm text-muted-foreground">
            Resolution note
          </p>

          {editing === "resolutionNote" ? (
            <div className="space-y-2">
              <textarea
                className={`${fieldClass} min-h-28 resize-none`}
                maxLength={2000}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                disabled={saving}
                placeholder="Add a resolution note..."
              />
              <p className="text-xs text-muted-foreground">
                {draft.length}/2000 characters
              </p>
              <EditActions
                saving={saving}
                onSave={handleSave}
                onCancel={cancelEdit}
              />
            </div>
          ) : (
            <div className="space-y-2">
              <p className="whitespace-pre-wrap text-sm">
                {report.resolutionNote || "No resolution note added."}
              </p>
              {ability.resolutionNote && (
                <button
                  type="button"
                  onClick={() =>
                    startEdit(
                      "resolutionNote",
                      report.resolutionNote ?? "",
                    )
                  }
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Edit
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Photos */}
      <section className="rounded-xl border bg-card p-5">
        <h2 className="mb-4 text-base font-semibold">
          Photos ({report.photos.length})
        </h2>

        {report.photos.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No photos attached to this report.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {report.photos.map((photo) => (
              <a
                key={photo.fileId}
                href={photo.url}
                target="_blank"
                rel="noreferrer"
                className="group overflow-hidden rounded-lg border"
              >
                <img
                  src={photo.url}
                  alt={photo.caption ?? "Report photo"}
                  className="aspect-square w-full object-cover transition-transform group-hover:scale-[1.02]"
                />
                {photo.caption && (
                  <p className="p-2 text-xs text-muted-foreground">
                    {photo.caption}
                  </p>
                )}
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Released result */}
      {report.releasedResult && (
        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-4 text-base font-semibold">Released lab result</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <DetailItem label="Identified disease">
              {report.releasedResult.diseaseNameEn}
            </DetailItem>
            <DetailItem label="Released at">
              {report.releasedResult.releasedAt
                ? new Date(report.releasedResult.releasedAt).toLocaleString()
                : "—"}
            </DetailItem>
          </div>
          <div className="mt-5">
            <DetailItem label="Findings">
              <p className="whitespace-pre-wrap font-normal">
                {report.releasedResult.findingText}
              </p>
            </DetailItem>
          </div>
          <div className="mt-5">
            <DetailItem label="Recommendations">
              <p className="whitespace-pre-wrap font-normal">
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
        className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save"}
      </button>
      <button
        type="button"
        onClick={onCancel}
        disabled={saving}
        className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-50"
      >
        Cancel
      </button>
    </div>
  );
}
