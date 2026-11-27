import { db } from "@/lib/db";
import {
  diseaseReports,
  farmers,
  staffProfiles,
  reportPhotos,
} from "@/lib/db/schema/business-schema";
import { getSession } from "@/lib/auth/session";
import { createApiResponse, handleApiError } from "@/server/actions/http";
import { eq } from "drizzle-orm";
import { deleteFile } from "@/server/storage";
import { NextRequest } from "next/server";

/** DELETE /api/reports/:id/photos/:photoId - Delete a photo */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; photoId: string }> },
) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return handleApiError(new Error("UNAUTHORIZED"));
    }

    const { id, photoId } = await params;
    const reportId = Number(id);
    const photoIdNum = Number(photoId);

    if (isNaN(reportId) || reportId <= 0) {
      return handleApiError(new Error("INVALID_ID"));
    }

    if (isNaN(photoIdNum) || photoIdNum <= 0) {
      return handleApiError(new Error("INVALID_ID"));
    }

    // Get the report first to check status and ownership
    const report = await db
      .select({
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

    // Verify photo belongs to this report
    const photo = await db
      .select({ id: reportPhotos.id, storageKey: reportPhotos.storageKey })
      .from(reportPhotos)
      .where(eq(reportPhotos.id, photoIdNum))
      .limit(1);

    if (photo.length === 0) {
      return handleApiError(new Error("NOT_FOUND"));
    }

    // Only allow deletion if report is not yet under review
    if (r.status === "under_review") {
      return handleApiError(new Error("CANNOT_DELETE_AFTER_REVIEW"));
    }

    // Authorization checks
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

    // Delete from ImageKit and database
    await deleteFile(photo[0].storageKey);

    // Delete from database
    await db.delete(reportPhotos).where(eq(reportPhotos.id, photoIdNum));

    return createApiResponse({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
