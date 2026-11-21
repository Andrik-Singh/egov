/**
 * Allowed report status transitions per SRS 5.2.
 * `submitted` → `under_review` → `sample_requested` → `resolved` → `closed`.
 * A report may move to `resolved` without a sample if advice alone is sufficient.
 */

export type ReportStatus =
  | "submitted"
  | "under_review"
  | "sample_requested"
  | "resolved"
  | "closed";

/** Map of current status -> allowed next statuses. */
export const ALLOWED_REPORT_TRANSITIONS: Record<ReportStatus, ReportStatus[]> =
  {
    submitted: ["under_review"],
    under_review: ["sample_requested", "resolved"],
    sample_requested: ["resolved"],
    resolved: ["closed"],
    closed: [],
  };

/** Check if a transition is allowed. */
export function isValidReportTransition(
  from: ReportStatus,
  to: ReportStatus,
): boolean {
  return ALLOWED_REPORT_TRANSITIONS[from]?.includes(to) ?? false;
}

/** Get allowed next statuses for a given current status. */
export function getAllowedNextReportStatuses(
  status: ReportStatus,
): ReportStatus[] {
  return ALLOWED_REPORT_TRANSITIONS[status] ?? [];
}

/** Check if a status is terminal (no further transitions allowed). */
export function isTerminalReportStatus(status: ReportStatus): boolean {
  return ALLOWED_REPORT_TRANSITIONS[status].length === 0;
}

/** All statuses in order for display. */
export const REPORT_STATUS_ORDER: ReportStatus[] = [
  "submitted",
  "under_review",
  "sample_requested",
  "resolved",
  "closed",
];

/** Status display labels (for UI). */
export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  submitted: "Submitted",
  under_review: "Under Review",
  sample_requested: "Sample Requested",
  resolved: "Resolved",
  closed: "Closed",
};

/** Status colors for badges. */
export const REPORT_STATUS_COLORS: Record<ReportStatus, string> = {
  submitted: "bg-gray-100 text-gray-800",
  under_review: "bg-blue-100 text-blue-800",
  sample_requested: "bg-indigo-100 text-indigo-800",
  resolved: "bg-green-100 text-green-800",
  closed: "bg-slate-100 text-slate-800",
};
