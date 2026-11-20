/**
 * Allowed sample status transitions per SRS 5.1.
 * Each transition is a directed edge in the status graph.
 */

export type SampleStatus =
  | "registered"
  | "in_transit"
  | "received"
  | "testing"
  | "result_ready"
  | "released"
  | "rejected";

/** Map of current status -> allowed next statuses. */
export const ALLOWED_TRANSITIONS: Record<SampleStatus, SampleStatus[]> = {
  registered: ["in_transit", "received", "rejected"],
  in_transit: ["received", "rejected"],
  received: ["testing", "rejected"],
  testing: ["result_ready", "rejected"],
  result_ready: ["released", "testing"],
  released: [],
  rejected: [],
};

/** Check if a transition is allowed. */
export function isValidTransition(
  from: SampleStatus,
  to: SampleStatus,
): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

/** Get allowed next statuses for a given current status. */
export function getAllowedNextStatuses(status: SampleStatus): SampleStatus[] {
  return ALLOWED_TRANSITIONS[status] ?? [];
}

/** Check if a status is terminal (no further transitions allowed). */
export function isTerminalStatus(status: SampleStatus): boolean {
  return ALLOWED_TRANSITIONS[status].length === 0;
}

/** All statuses in order for display. */
export const STATUS_ORDER: SampleStatus[] = [
  "registered",
  "in_transit",
  "received",
  "testing",
  "result_ready",
  "released",
  "rejected",
];

/** Status display labels (for UI). */
export const STATUS_LABELS: Record<SampleStatus, string> = {
  registered: "Registered",
  in_transit: "In Transit",
  received: "Received",
  testing: "Testing",
  result_ready: "Result Ready",
  released: "Released",
  rejected: "Rejected",
};

/** Status colors for badges. */
export const STATUS_COLORS: Record<SampleStatus, string> = {
  registered: "bg-gray-100 text-gray-800",
  in_transit: "bg-blue-100 text-blue-800",
  received: "bg-indigo-100 text-indigo-800",
  testing: "bg-yellow-100 text-yellow-800",
  result_ready: "bg-orange-100 text-orange-800",
  released: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};
