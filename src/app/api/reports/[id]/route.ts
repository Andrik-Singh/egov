import { db } from "@/lib/db";
import {
  diseaseReports,
  farmers,
  crops,
  districts,
  municipalities,
  reportPhotos,
  diseases,
  samples,
  labResults,
} from "@/lib/db/schema/business-schema";
import { user } from "@/lib/db/schema/auth-schema";
import { staffProfiles } from "@/lib/db/schema/business-schema";
import { getSession } from "@/lib/auth/session";
import { createApiResponse, handleApiError } from "@/server/actions/http";
import { z } from "zod";
import { getReport, updateReportStatus } from "@/server/services/report";
import { isValidReportTransition } from "@/server/rules/report-transitions";
import { eq, and } from "drizzle-orm";
import { NextRequest } from "next/server";

// Schema for status update
const statusUpdateSchema = z.object({
  status: z.enum([
    "submitted",
    "under_review",
    "sample_requested",
    "resolved",
    "closed",
  ]),
  assignedTo: z.string().optional(),
  resolutionNote: z.string().max(5000).optional(),
});

/** GET /api/reports/:id - Get report details */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return handleApiError(new Error("UNAUTHORIZED"));
    }

    const { id } = await params;
    const reportId = Number(id);
    if (isNaN(reportId) || reportId <= 0) {
      return handleApiError(new Error("INVALID_ID"));
    }

    const result = await getReport(session.user.id, reportId);

    if (!result) {
      return handleApiError(new Error("NOT_FOUND"));
    }

    return createApiResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}

/** PATCH /api/reports/:id - Update report status (scientist only) */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return handleApiError(new Error("UNAUTHORIZED"));
    }

    const roles = await (async () => {
      const { getRoles } = await import("@/lib/auth/session");
      return getRoles(session.user.id);
    })();

    const isScientist = roles.includes("scientist");
    const isAdmin = roles.includes("admin");

    if (!isScientist && !isAdmin) {
      return handleApiError(new Error("FORBIDDEN"));
    }

    const { id } = await params;
    const reportId = Number(id);
    if (isNaN(reportId) || reportId <= 0) {
      return handleApiError(new Error("INVALID_ID"));
    }

    const body = await request.json();
    const parsed = statusUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    // Get current report to validate transition
    const report = await db
      .select({ status: diseaseReports.status })
      .from(diseaseReports)
      .where(eq(diseaseReports.id, reportId))
      .limit(1);

    if (report.length === 0) {
      return handleApiError(new Error("NOT_FOUND"));
    }

    const currentStatus = report[0].status;

    // Validate transition
    if (!isValidReportTransition(currentStatus, parsed.data.status)) {
      return handleApiError(new Error("INVALID_TRANSITION"));
    }

    // Validate resolution note is required for 'resolved' status
    if (parsed.data.status === "resolved" && !parsed.data.resolutionNote) {
      return Response.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Resolution note is required when resolving a report",
            fields: { resolutionNote: ["Resolution note is required"] },
          },
        },
        { status: 400 },
      );
    }

    // Update the report
    const updateData: Record<string, unknown> = {};

    if (parsed.data.status) updateData.status = parsed.data.status;
    if (parsed.data.assignedTo) updateData.assignedTo = parsed.data.assignedTo;
    if (parsed.data.resolutionNote)
      updateData.resolutionNote = parsed.data.resolutionNote;

    await db
      .update(diseaseReports)
      .set(updateData)
      .where(eq(diseaseReports.id, reportId));

    return createApiResponse({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
