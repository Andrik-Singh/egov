import { db } from "@/lib/db";
import {
  diseaseReports,
  farmers,
  crops,
  districts,
  reportPhotos,
} from "@/lib/db/schema/business-schema";
import { user } from "@/lib/db/schema/auth-schema";
import { getSession } from "@/lib/session";
import { createApiResponse, handleApiError } from "@/lib/http";
import { z } from "zod";
import { submitReport, listReports } from "@/server/services/report";
import { reports } from "@/lib/config";
import { NextRequest } from "next/server";

// Query params schema for validation
const reportListSchema = z.object({
  cropId: z
    .string()
    .optional()
    .transform((val) => (val ? Number(val) : undefined)),
  districtId: z
    .string()
    .optional()
    .transform((val) => (val ? Number(val) : undefined)),
  status: z
    .enum([
      "submitted",
      "under_review",
      "sample_requested",
      "resolved",
      "closed",
    ])
    .optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z
    .string()
    .optional()
    .transform((val) => (val ? Number(val) : 1)),
  pageSize: z
    .string()
    .optional()
    .transform((val) => (val ? Number(val) : 20)),
});

// Body schema for report submission
const reportSubmissionSchema = z.object({
  cropId: z.number().int().positive(),
  suspectedDiseaseId: z.number().int().positive().optional(),
  symptomsText: z.string().min(1).max(5000),
  severity: z.enum(["low", "moderate", "high", "unknown"]).default("unknown"),
  observedOn: z.string().transform((val) => new Date(val)),
  districtId: z.number().int().positive(),
  municipalityId: z.number().int().positive().optional(),
  wardNo: z.number().int().min(1).max(35).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  channel: z.enum(["web", "sms", "office_assisted"]).default("web"),
  farmerId: z.number().int().positive().optional(),
});

/** GET /api/reports - List reports */
export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return handleApiError(new Error("UNAUTHORIZED"));
    }

    const url = new URL(request.url);
    const searchParams = Object.fromEntries(url.searchParams);

    const parsed = reportListSchema.safeParse(searchParams);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const filters = {
      cropId: parsed.data.cropId,
      districtId: parsed.data.districtId,
      status: parsed.data.status,
      from: parsed.data.from ? new Date(parsed.data.from) : undefined,
      to: parsed.data.to ? new Date(parsed.data.to) : undefined,
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
    };

    const result = await listReports(session.user.id, filters);

    return createApiResponse(result, {
      page: result.page,
      pageSize: result.pageSize,
      total: result.total,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/** POST /api/reports - Submit a new report */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return handleApiError(new Error("UNAUTHORIZED"));
    }

    const body = await request.json();
    const parsed = reportSubmissionSchema.safeParse(body);

    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    // Handle optional farmerId - if not provided, will use the logged-in farmer's own
    const submitData = {
      ...parsed.data,
      farmerId: parsed.data.farmerId || 0, // Service will handle this
    };

    const result = await submitReport(
      submitData,
      session.user.id,
      parsed.data.channel || "web",
    );

    return createApiResponse(
      { reportId: result.reportId, reportCode: result.reportCode },
      undefined,
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
