import { z } from "zod";
import { getSession } from "@/lib/session";
import { handleApiError } from "@/lib/http";
import { generateStorageKey, getUploadAuthParams } from "@/server/storage";
import { reports } from "@/lib/config";
import { NextRequest } from "next/server";

// Schema for upload URL request
const uploadUrlSchema = z.object({
  mimeType: z.enum(["image/jpeg", "image/png"]),
  fileSize: z.number().int().positive(),
  originalName: z.string().optional(),
});

/** POST /api/reports/:id/photos/upload-url - Get ImageKit upload auth params */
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
    const parsed = uploadUrlSchema.safeParse(body);

    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    // Validate file size
    if (parsed.data.fileSize > reports.maxPhotoSizeBytes) {
      return Response.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: `File size exceeds maximum of ${reports.maxPhotoSizeMb}MB`,
            fields: { fileSize: [`Max size is ${reports.maxPhotoSizeMb}MB`] },
          },
        },
        { status: 400 },
      );
    }

    // Generate storage key
    const storageKey = generateStorageKey(
      reportId,
      parsed.data.originalName ||
        `photo.${parsed.data.mimeType === "image/png" ? "png" : "jpg"}`,
    );

    // Get upload auth parameters from ImageKit
    // The client will use these auth params to upload directly to ImageKit
    const authParams = await getUploadAuthParams(
      // Create a minimal File object for ImageKit auth
      new File(
        [],
        parsed.data.originalName || `report-photo-${Date.now()}.jpg`,
        { type: parsed.data.mimeType },
      ),
      {
        fileName: parsed.data.originalName,
        folder: `reports`,
        tags: ["report-photo"],
      },
    );

    return Response.json(
      {
        data: {
          // Return the ImageKit auth params for the client to use
          // The client will use these to upload directly to ImageKit
          token: authParams.token,
          expire: authParams.expire,
          signature: authParams.signature,
          publicKey: authParams.publicKey,
          // Also return the storage key for DB tracking
          storageKey,
          mimeType: parsed.data.mimeType,
          fileSize: parsed.data.fileSize,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "FILE_TOO_LARGE") {
      return Response.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "File size exceeds maximum allowed",
          },
        },
        { status: 400 },
      );
    }
    if (error instanceof Error && error.message === "INVALID_FILE_TYPE") {
      return Response.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid file type. Only JPEG and PNG are allowed",
          },
        },
        { status: 400 },
      );
    }
    return handleApiError(error);
  }
}
