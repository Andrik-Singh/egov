import { z } from "zod";
import { db } from "@/lib/db";
import {
  diseaseReports,
  farmers,
  staffProfiles,
  reportPhotos,
} from "@/lib/db/schema/business-schema";
import { user } from "@/lib/db/schema/auth-schema";
import { getSession } from "@/lib/auth/session";
import { createApiResponse, handleApiError } from "@/server/actions/http";
import { eq, sql } from "drizzle-orm";
import { addPhoto } from "@/server/services/report";
import { NextRequest } from "next/server";

// Schema for photo save
const photoSaveSchema = z.object({
  storageKey: z.string().min(1),
  mimeType: z.enum(["image/jpeg", "image/png"]),
  fileSizeKb: z.number().int().positive(),
  caption: z.string().max(200).optional(),
});

/** POST /api/reports/:id/photos - Save photo metadata after upload */
export async function POST(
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

    const body = await request.json();
    const parsed = photoSaveSchema.safeParse(body);

    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    // Verify report exists and user has access
    const report = await db
      .select({
        id: diseaseReports.id,
        status: diseaseReports.status,
        farmerId: diseaseReports.farmerId,
        districtId: diseaseReports.districtId,
      })
      .from(diseaseReports)
      .where(eq(diseaseReports.id, reportId))
      .limit(1);

    if (report.length === 0) {
      return handleApiError(new Error("NOT_FOUND"));
    }

    const r = report[0];

    // Check photo count limit (max 5 per report)
    const photoCount = await db
      .select({ count: sql`COUNT(*)` })
      .from(reportPhotos)
      .where(eq(reportPhotos.reportId, reportId))
      .then((rows) => Number(rows[0]?.count ?? 0));

    if (photoCount >= 5) {
      return Response.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Maximum 5 photos per report",
            fields: { _form: ["Maximum 5 photos per report"] },
          },
        },
        { status: 400 },
      );
    }

    // Authorization check
    const roles = await (async () => {
      const { getRoles } = await import("@/lib/auth/session");
      return getRoles(session.user.id);
    })();

    const isFarmer = roles.includes("farmer");
    const isOffice = roles.includes("office");
    const isScientist = roles.includes("scientist");
    const isAdmin = roles.includes("admin");

    if (isFarmer) {
      const farmer = await db
        .select({ id: farmers.id })
        .from(farmers)
        .where(eq(farmers.userId, session.user.id))
        .limit(1);
      if (!farmer.length || farmer[0].id !== r.farmerId) {
        return handleApiError(new Error("FORBIDDEN"));
      }
    } else if (isOffice) {
      const profile = await db
        .select({ districtId: staffProfiles.districtId })
        .from(staffProfiles)
        .where(eq(staffProfiles.userId, session.user.id))
        .limit(1);
      if (!profile.length || r.districtId !== profile[0].districtId) {
        return handleApiError(new Error("FORBIDDEN"));
      }
    } else if (!isScientist && !isAdmin) {
      return handleApiError(new Error("FORBIDDEN"));
    }

    const result = await addPhoto(reportId, parsed.data);

    return createApiResponse(result, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
