/**
 * Human-readable code generation for reports and samples.
 * Pattern: RPT-YYYY-NNNNNN / SMP-YYYY-NNNNNN
 * The sequence number comes from the database identity column.
 */

/** Generate a report code from the identity value. */
export function generateReportCode(identityValue: number): string {
  const year = new Date().getFullYear();
  const padded = String(identityValue).padStart(6, "0");
  return `RPT-${year}-${padded}`;
}

/** Generate a sample code from the identity value. */
export function generateSampleCode(identityValue: number): string {
  const year = new Date().getFullYear();
  const padded = String(identityValue).padStart(6, "0");
  return `SMP-${year}-${padded}`;
}

/** Parse a report code to extract year and sequence. */
export function parseReportCode(
  code: string,
): { year: number; sequence: number } | null {
  const match = code.match(/^RPT-(\d{4})-(\d{6})$/);
  if (!match) return null;
  return { year: parseInt(match[1], 10), sequence: parseInt(match[2], 10) };
}

/** Parse a sample code to extract year and sequence. */
export function parseSampleCode(
  code: string,
): { year: number; sequence: number } | null {
  const match = code.match(/^SMP-(\d{4})-(\d{6})$/);
  if (!match) return null;
  return { year: parseInt(match[1], 10), sequence: parseInt(match[2], 10) };
}
