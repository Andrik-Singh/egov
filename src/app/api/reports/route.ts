import { db } from "@/lib/db";
import {
  diseaseReports,
  farmers,
  crops,
  districts,
  reportPhotos,
} from "@/lib/db/schema/business-schema";
import { user } from "@/lib/db/schema/auth-schema";
import { getSession } from "@/lib/auth/session";
import { createApiResponse, handleApiError } from "@/server/actions/http";
import { submitReport, listReports } from "@/server/services/report";
import { NextRequest } from "next/server";
import { listReportsAction, submitReportAction } from "@/server/actions/reports";
import { revalidatePath } from "next/cache";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return handleApiError(new Error("UNAUTHORIZED"));
    }

    const url = new URL(request.url);
    const searchParams = Object.fromEntries(url.searchParams);

    const result = await listReportsAction(searchParams);

    return createApiResponse(result, {
      page: result.page,
      pageSize: result.pageSize,
      total: result.total,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return handleApiError(new Error("UNAUTHORIZED"));
    }

    const body = await request.json();
    const result = await submitReportAction(body);

    revalidatePath("/reports");
    return createApiResponse(result,undefined,201)
  } catch (error) {
    return handleApiError(error);
  }
}
