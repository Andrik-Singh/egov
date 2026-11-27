"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { listReports, submitReport } from "@/server/services/report";
import { createApiResponse, handleApiError } from "@/server/actions/http";
import { normalizeFormInput } from "@/lib/utils";
import { reportFiltersSchema, submitReportFormSchema } from "../validators/report-form-schema";

export async function authorizeUser() {
  try {
    const session = await getSession();
    if (!session?.user) {
      throw new Error("UNAUTHORIZED");
    }
    return { id: session.user.id };
  } catch (e) {
    throw new Error("UNAUTHORIZED");
  }
}

export async function submitReportAction(formData: unknown) {
  try {
    const user = await authorizeUser();
    const raw = normalizeFormInput(formData)

    const parsed = submitReportFormSchema.safeParse({
      cropId: raw.cropId ? Number(raw.cropId) : undefined,
      suspectedDiseaseId: raw.suspectedDiseaseId
        ? Number(raw.suspectedDiseaseId)
        : undefined,
      symptomsText: raw.symptomsText,
      severity: raw.severity || "unknown",
      observedOn: raw.observedOn,
      districtId: raw.districtId ? Number(raw.districtId) : undefined,
      municipalityId: raw.municipalityId
        ? Number(raw.municipalityId)
        : undefined,
      wardNo: raw.wardNo ? Number(raw.wardNo) : undefined,
      latitude: raw.latitude ? Number(raw.latitude) : undefined,
      longitude: raw.longitude ? Number(raw.longitude) : undefined,
      farmerId: raw.farmerId ? Number(raw.farmerId) : undefined,
    });

    if (!parsed.success) {
      return handleApiError(parsed.error);
    }
    const result = await submitReport(parsed.data, user.id, 'web');

    revalidatePath("/reports");
    return { result };
  } catch (error) {
    return handleApiError(error);
  }
}

export async function listReportsAction(formData:unknown) {
  const raw=normalizeFormInput(formData)
  const parsed = reportFiltersSchema.safeParse({
    search: raw.search || undefined,
    cropId: raw.cropId ? Number(raw.cropId) : undefined,
    districtId: raw.districtId ? Number(raw.districtId) : undefined,
    severity: raw.severity || undefined,
    page: raw.page ? Number(raw.page) : undefined,
    pageSize: raw.pageSize ? Number(raw.pageSize) : undefined,
  });

  if (!parsed.success) {
    throw new Error("VALIDATION_ERROR");
  }

  return listReports(parsed.data);
}
