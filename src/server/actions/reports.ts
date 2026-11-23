"use server"
import { z } from "zod";
import {
  listReports,
  submitReport,
  getReport,
  updateReportStatus,
  addPhoto,
  deletePhoto,
} from "../services/report";
import { getSession, requireAuthAndRoles } from "@/lib/session";
import { createApiResponse, handleApiError } from "@/lib/http";

// Types
type ReportFormState = {
  success: boolean;
  data?: any;
  error?: string;
  fieldErrors?: Record<string, string[]>;
};

/** Submit a new report (form action). */
export async function submitReportAction(
  prevState: ReportFormState,
  formData: FormData,
): Promise<ReportFormState> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "UNAUTHORIZED" };
    }

    const channel =
      formData.get("channel") === "office_assisted" ? "office_assisted" : "web";

    const data = {
      cropId: Number(formData.get("cropId")),
      suspectedDiseaseId: formData.get("suspectedDiseaseId")
        ? Number(formData.get("suspectedDiseaseId"))
        : undefined,
      symptomsText: formData.get("symptomsText") as string,
      severity:
        (formData.get("severity") as "low" | "moderate" | "high" | "unknown") ||
        "unknown",
      observedOn: new Date(formData.get("observedOn") as string),
      districtId: Number(formData.get("districtId")),
      municipalityId: formData.get("municipalityId")
        ? Number(formData.get("municipalityId"))
        : undefined,
      wardNo: formData.get("wardNo")
        ? Number(formData.get("wardNo"))
        : undefined,
      latitude: formData.get("latitude")
        ? Number(formData.get("latitude"))
        : undefined,
      longitude: formData.get("longitude")
        ? Number(formData.get("longitude"))
        : undefined,
      farmerId: formData.get("farmerId")
        ? Number(formData.get("farmerId"))
        : undefined,
    };

    if (channel === "office_assisted" && !data.farmerId) {
      return {
        success: false,
        error: "Farmer ID is required for office-assisted submission",
      };
    }

    // If no farmerId provided, will use the logged-in farmer's own
    if (!data.farmerId) {
      data.farmerId = undefined;
    }

    const result = await submitReport(data, session.user.id, channel);

    return { success: true, data: result };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "FORBIDDEN") {
        return { success: false, error: "Access forbidden" };
      }
      if (error.message === "NO_FARMER_PROFILE") {
        return { success: false, error: "Farmer profile not found" };
      }
      return { success: false, error: error.message };
    }
    return { success: false, error: "Unexpected error" };
  }
}

/** Get report list (form action). */
export async function listReportsAction(
  filters: any = {},
): Promise<{ data: any[]; total: number; page: number; pageSize: number }> {
  const session = await getSession();
  if (!session?.user) {
    return { data: [], total: 0, page: 1, pageSize: 20 };
  }

  const result = await listReports(session.user.id, filters);
  return result;
}
