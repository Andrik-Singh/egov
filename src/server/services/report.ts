import { and, count, desc, eq, ilike, isNotNull, or, sql } from "drizzle-orm";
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
import { getRoles, requireDistrictScope } from "@/lib/session";
import { generateReportCode } from "@/server/rules/codes";
import { isValidReportTransition } from "@/server/rules/report-transitions";

/** Result shape for report list. */
export type ReportListItem = {
  reportId: number;
  reportCode: string | null;
  farmerId: number;
  farmerName: string;
  cropNameEn: string | null;
  cropNameNe: string | null;
  symptomsText: string;
  severity: "low" | "moderate" | "high" | "unknown";
  observedOn: Date;
  districtNameEn: string | null;
  status:
    | "submitted"
    | "under_review"
    | "sample_requested"
    | "resolved"
    | "closed";
  channel: "web" | "sms" | "office_assisted";
  createdAt: Date;
  photoCount: number;
  sampleStatus: string | null;
};

/** Result shape for report detail. */
export type ReportDetail = Omit<
  ReportListItem,
  "photoCount" | "sampleStatus"
> & {
  municipalityNameEn: string | null;
  wardNo: number | null;
  latitude: string | null;
  longitude: string | null;
  assignedTo: { userId: string; name: string } | null;
  resolutionNote: string | null;
  releasedResult: {
    findingText?: string;
    recommendation?: string;
    releasedAt?: Date | null;
    diseaseNameEn?: string | null;
  } | null;
  photos: Array<{
    photoId: number;
    storageKey: string;
    mimeType: string;
    fileSizeKb: number;
    caption: string | null;
    uploadedAt: Date;
  }>;
};

/** Filters for listing reports. */
export type ReportFilters = {
  search?: string;
  cropId?: number;
  districtId?: number;
  status?:
    | "submitted"
    | "under_review"
    | "sample_requested"
    | "resolved"
    | "closed";
  from?: Date;
  to?: Date;
  page?: number;
  pageSize?: number;
};

/** Create report submission data. */
export type SubmitReportData = {
  cropId: number;
  suspectedDiseaseId?: number;
  symptomsText: string;
  severity: "low" | "moderate" | "high" | "unknown";
  observedOn: Date;
  districtId: number;
  municipalityId?: number;
  wardNo?: number;
  latitude?: number;
  longitude?: number;
  farmerId?: number; // Optional - if not provided, will use logged-in farmer's own
};

/** Status update data. */
export type UpdateStatusData = {
  status:
    | "submitted"
    | "under_review"
    | "sample_requested"
    | "resolved"
    | "closed";
  assignedTo?: string;
  resolutionNote?: string;
};

/** Submit a disease report. */
export async function submitReport(
  data: SubmitReportData,
  requesterId: string,
  channel: "web" | "sms" | "office_assisted" = "web",
): Promise<{ reportId: number; reportCode: string | null }> {
  const roles = await getRoles(requesterId);
  const isFarmer = roles.includes("farmer");
  const isOffice = roles.includes("office");
  const isAdmin = roles.includes("admin");

  if (!isFarmer && !isOffice && !isAdmin) {
    throw new Error("FORBIDDEN");
  }

  // For farmer submission, farmerId must be their own
  let targetFarmerId: number;
  if (isFarmer && !isAdmin) {
    // Get the farmer profile for the logged-in user
    const farmer = await db
      .select({ id: farmers.id })
      .from(farmers)
      .where(eq(farmers.userId, requesterId))
      .limit(1);

    if (farmer.length === 0) {
      throw new Error("NO_FARMER_PROFILE");
    }
    targetFarmerId = farmer[0].id;

    // Verify the farmerId matches the user's farmer profile
    if (data.farmerId && data.farmerId !== targetFarmerId) {
      throw new Error("FORBIDDEN");
    }
  } else if (data.farmerId) {
    targetFarmerId = data.farmerId;
  } else if (isAdmin) {
    // Admin can submit without farmerId (will be assigned later)
    targetFarmerId = 0;
  } else {
    throw new Error("FORBIDDEN");
  }

  // For office submission, check district scope
  if (isOffice && !isAdmin && data.districtId) {
    await requireDistrictScope(requesterId, data.districtId);
  }

  // Verify crop exists
  const crop = await db
    .select({ id: crops.id })
    .from(crops)
    .where(eq(crops.id, data.cropId))
    .limit(1);

  if (crop.length === 0) {
    throw new Error("CROP_NOT_FOUND");
  }

  // Insert the report (reportCode will be null initially, then updated)
  const insertData = {
    farmerId: targetFarmerId || data.farmerId!,
    enteredBy: requesterId,
    cropId: data.cropId,
    suspectedDiseaseId: data.suspectedDiseaseId,
    symptomsText: data.symptomsText,
    severity: data.severity,
    observedOn: data.observedOn,
    districtId: data.districtId,
    municipalityId: data.municipalityId,
    wardNo: data.wardNo,
    latitude: data.latitude?.toString(),
    longitude: data.longitude?.toString(),
    channel,
    status: "submitted" as const,
    reportCode: null as string | null,
  };

  const result = await db.insert(diseaseReports).values(insertData).returning({
    reportId: diseaseReports.id,
    reportCode: diseaseReports.reportCode,
  });

  // Generate and update the report code based on identity value
  if (result.length > 0) {
    const code = generateReportCode(result[0].reportId);
    await db
      .update(diseaseReports)
      .set({ reportCode: code })
      .where(eq(diseaseReports.id, result[0].reportId));
    result[0].reportCode = code;
  }

  return result[0];
}

/** List reports with filters. */
export async function listReports(
  requesterId: string,
  filters: ReportFilters = {},
): Promise<{
  data: ReportListItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}> {
  const roles = await getRoles(requesterId);
  const isFarmer = roles.includes("farmer");
  const isOffice = roles.includes("office");
  const isScientist = roles.includes("scientist");
  const isAdmin = roles.includes("admin");
  const isLab = roles.includes("lab");

  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 20;
  const offset = (page - 1) * pageSize;

  // Get farmer ID for farmer users
  let farmerIdFilter: number | null = null;
  if (isFarmer) {
    const farmer = await db
      .select({ id: farmers.id })
      .from(farmers)
      .where(eq(farmers.userId, requesterId))
      .limit(1);

    if (farmer.length === 0) {
      return {
        data: [],
        page,
        pageSize,
        total: 0,
        totalPages: 0,
      };
    }
    farmerIdFilter = farmer[0].id;
  }

  // Build conditions
  const conditions = [];

  // Role-based filtering
  if (isFarmer && farmerIdFilter) {
    conditions.push(eq(diseaseReports.farmerId, farmerIdFilter));
  } else if (isOffice) {
    const profile = await db
      .select({ districtId: staffProfiles.districtId })
      .from(staffProfiles)
      .where(eq(staffProfiles.userId, requesterId))
      .limit(1);

    if (profile.length === 0 || profile[0].districtId === null) {
      return {
        data: [],
        page,
        pageSize,
        total: 0,
        totalPages: 0,
      };
    }

    conditions.push(eq(diseaseReports.districtId, profile[0].districtId));
  }
  // Scientists, lab, and admin can see all reports

  // Additional filters
  if (filters.cropId) {
    conditions.push(eq(diseaseReports.cropId, filters.cropId));
  }
  if (filters.districtId) {
    conditions.push(eq(diseaseReports.districtId, filters.districtId));
  }
  if (filters.status) {
    conditions.push(eq(diseaseReports.status, filters.status));
  }
  if (filters.from) {
    conditions.push(sql`${diseaseReports.observedOn} >= ${filters.from}`);
  }
  if (filters.to) {
    conditions.push(sql`${diseaseReports.observedOn} <= ${filters.to}`);
  }
  if (filters.search) {
    conditions.push(ilike(diseaseReports.symptomsText, `%${filters.search}%`));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // Get total count
  const totalResult = await db
    .select({ count: count() })
    .from(diseaseReports)
    .where(whereClause);
  const total = totalResult[0]?.count ?? 0;

  // Get paginated data with joins
  const data = await db
    .select({
      reportId: diseaseReports.id,
      reportCode: diseaseReports.reportCode,
      farmerId: diseaseReports.farmerId,
      symptomsText: diseaseReports.symptomsText,
      severity: diseaseReports.severity,
      observedOn: diseaseReports.observedOn,
      status: diseaseReports.status,
      channel: diseaseReports.channel,
      createdAt: diseaseReports.createdAt,
      cropNameEn: crops.nameEn,
      cropNameNe: crops.nameNe,
      districtNameEn: districts.nameEn,
    })
    .from(diseaseReports)
    .leftJoin(farmers, eq(diseaseReports.farmerId, farmers.id))
    .leftJoin(crops, eq(diseaseReports.cropId, crops.id))
    .leftJoin(districts, eq(diseaseReports.districtId, districts.id))
    .where(whereClause)
    .orderBy(desc(diseaseReports.observedOn))
    .limit(pageSize)
    .offset(offset);

  // Map to include farmer name and photo count
  const result = await Promise.all(
    data.map(async (r) => {
      const farmerInfo = await db
        .select({ fullName: farmers.fullName })
        .from(farmers)
        .where(eq(farmers.id, r.farmerId))
        .limit(1);

      const photoCount = await db
        .select({ count: count() })
        .from(reportPhotos)
        .where(eq(reportPhotos.reportId, r.reportId))
        .then((rows) => rows[0]?.count ?? 0);

      return {
        reportId: r.reportId,
        reportCode: r.reportCode,
        farmerId: r.farmerId,
        farmerName: farmerInfo[0]?.fullName ?? "Unknown",
        cropNameEn: r.cropNameEn,
        cropNameNe: r.cropNameNe,
        symptomsText: r.symptomsText,
        severity: r.severity,
        observedOn: r.observedOn,
        districtNameEn: r.districtNameEn,
        status: r.status,
        channel: r.channel,
        createdAt: r.createdAt,
        photoCount,
        sampleStatus: null,
      };
    }),
  );

  return {
    data: result,
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

/** Get report details. */
export async function getReport(
  requesterId: string,
  reportId: number,
): Promise<ReportDetail | null> {
  const roles = await getRoles(requesterId);
  const isFarmer = roles.includes("farmer");
  const isOffice = roles.includes("office");
  const isScientist = roles.includes("scientist");
  const isLab = roles.includes("lab");
  const isAdmin = roles.includes("admin");

  // Get the report
  const report = await db
    .select()
    .from(diseaseReports)
    .where(eq(diseaseReports.id, reportId))
    .limit(1);

  if (report.length === 0) {
    return null;
  }

  const r = report[0];

  // Authorization checks
  if (isFarmer) {
    const farmer = await db
      .select({ id: farmers.id })
      .from(farmers)
      .where(eq(farmers.userId, requesterId))
      .limit(1);

    if (farmer.length === 0 || farmer[0].id !== r.farmerId) {
      throw new Error("FORBIDDEN");
    }
  } else if (isOffice) {
    const profile = await db
      .select({ districtId: staffProfiles.districtId })
      .from(staffProfiles)
      .where(eq(staffProfiles.userId, requesterId))
      .limit(1);

    if (profile.length === 0) {
      throw new Error("FORBIDDEN");
    }

    if (r.districtId !== profile[0].districtId && r.enteredBy !== requesterId) {
      throw new Error("FORBIDDEN");
    }
  }
  // Scientists, lab, and admin can see all

  // Get farmer info
  const farmerInfo = await db
    .select({ fullName: farmers.fullName })
    .from(farmers)
    .where(eq(farmers.id, r.farmerId))
    .limit(1);

  // Get crop info
  const cropInfo = await db
    .select({ nameEn: crops.nameEn, nameNe: crops.nameNe })
    .from(crops)
    .where(eq(crops.id, r.cropId))
    .limit(1);

  // Get district info
  const districtInfo = await db
    .select({ nameEn: districts.nameEn })
    .from(districts)
    .where(eq(districts.id, r.districtId))
    .limit(1);

  // Get municipality info
  let municipalityName: string | null = null;
  if (r.municipalityId) {
    const muniInfo = await db
      .select({ nameEn: municipalities.nameEn })
      .from(municipalities)
      .where(eq(municipalities.id, r.municipalityId))
      .limit(1);
    municipalityName = muniInfo[0]?.nameEn ?? null;
  }

  // Get assigned scientist
  let assignedTo: { userId: string; name: string } | null = null;
  if (r.assignedTo) {
    const scientist = await db
      .select({ userId: user.id, name: user.name })
      .from(user)
      .where(eq(user.id, r.assignedTo))
      .limit(1);
    if (scientist.length > 0) {
      assignedTo = { userId: scientist[0].userId, name: scientist[0].name };
    }
  }

  // Get photos
  const photos = await db
    .select({
      photoId: reportPhotos.id,
      storageKey: reportPhotos.storageKey,
      mimeType: reportPhotos.mimeType,
      fileSizeKb: reportPhotos.fileSizeKb,
      caption: reportPhotos.caption,
      uploadedAt: reportPhotos.uploadedAt,
    })
    .from(reportPhotos)
    .where(eq(reportPhotos.reportId, reportId))
    .orderBy(reportPhotos.uploadedAt);

  // Get released result (only if released_at is not null per BR-01)
  let releasedResult: ReportDetail["releasedResult"] = null;
  if (r.status === "resolved") {
    const result = await db
      .select({
        findingText: labResults.findingText,
        recommendation: labResults.recommendation,
        releasedAt: labResults.releasedAt,
        diseaseNameEn: diseases.nameEn,
      })
      .from(samples)
      .innerJoin(labResults, eq(labResults.sampleId, samples.id))
      .leftJoin(diseases, eq(diseases.id, labResults.diseaseId))
      .where(
        and(eq(samples.reportId, reportId), isNotNull(labResults.releasedAt)),
      )
      .limit(1);

    if (result.length > 0) {
      releasedResult = {
        findingText: result[0]?.findingText,
        recommendation: result[0]?.recommendation,
        releasedAt: result[0]?.releasedAt,
        diseaseNameEn: result[0]?.diseaseNameEn,
      } as ReportDetail["releasedResult"];
    }
  }

  return {
    reportId: r.id,
    reportCode: r.reportCode,
    farmerId: r.farmerId,
    farmerName: farmerInfo[0]?.fullName ?? "Unknown",
    cropNameEn: cropInfo[0]?.nameEn ?? "",
    cropNameNe: cropInfo[0]?.nameNe ?? null,
    symptomsText: r.symptomsText,
    severity: r.severity,
    observedOn: r.observedOn,
    districtNameEn: districtInfo[0]?.nameEn ?? "",
    municipalityNameEn: municipalityName,
    wardNo: r.wardNo,
    latitude: r.latitude?.toString() ?? null,
    longitude: r.longitude?.toString() ?? null,
    status: r.status,
    channel: r.channel,
    assignedTo,
    resolutionNote: r.resolutionNote,
    createdAt: r.createdAt,
    releasedResult,
    photos: photos.map((p) => ({
      photoId: p.photoId,
      storageKey: p.storageKey,
      mimeType: p.mimeType,
      fileSizeKb: p.fileSizeKb,
      caption: p.caption,
      uploadedAt: p.uploadedAt,
    })),
  };
}

/** Update report status (scientist triage). */
export async function updateReportStatus(
  requesterId: string,
  reportId: number,
  data: UpdateStatusData,
): Promise<void> {
  // Only scientists can update status
  const roles = await getRoles(requesterId);
  if (!roles.includes("scientist") && !roles.includes("admin")) {
    throw new Error("FORBIDDEN");
  }

  // Get current report
  const report = await db
    .select({ status: diseaseReports.status })
    .from(diseaseReports)
    .where(eq(diseaseReports.id, reportId))
    .limit(1);

  if (report.length === 0) {
    throw new Error("NOT_FOUND");
  }

  const currentStatus = report[0].status;

  // Validate transition
  if (!isValidReportTransition(currentStatus, data.status)) {
    throw new Error("INVALID_TRANSITION");
  }

  // Validate resolution note is required for 'resolved' status
  if (data.status === "resolved" && !data.resolutionNote) {
    throw new Error("RESOLUTION_NOTE_REQUIRED");
  }

  // Update the report
  const updateData: Record<string, unknown> = {};

  if (data.status) updateData.status = data.status;
  if (data.assignedTo) updateData.assignedTo = data.assignedTo;
  if (data.resolutionNote) updateData.resolutionNote = data.resolutionNote;

  await db
    .update(diseaseReports)
    .set(updateData)
    .where(eq(diseaseReports.id, reportId));
}

/** Add a photo to a report. */
export async function addPhoto(
  reportId: number,
  data: {
    storageKey: string;
    mimeType: string;
    fileSizeKb: number;
    caption?: string;
  },
): Promise<{ photoId: number }> {
  const result = await db
    .insert(reportPhotos)
    .values({
      reportId,
      storageKey: data.storageKey,
      mimeType: data.mimeType,
      fileSizeKb: data.fileSizeKb,
      caption: data.caption,
    })
    .returning({ photoId: reportPhotos.id });

  return { photoId: result[0].photoId };
}

/** Delete a photo from a report. */
export async function deletePhoto(
  requesterId: string,
  reportId: number,
  photoId: number,
): Promise<void> {
  // Get the report first to check ownership
  const report = await db
    .select({
      status: diseaseReports.status,
      farmerId: diseaseReports.farmerId,
      enteredBy: diseaseReports.enteredBy,
      districtId: diseaseReports.districtId,
    })
    .from(diseaseReports)
    .where(eq(diseaseReports.id, reportId))
    .limit(1);

  if (report.length === 0) {
    throw new Error("NOT_FOUND");
  }

  const r = report[0];

  // Verify photo belongs to this report
  const photo = await db
    .select({ id: reportPhotos.id })
    .from(reportPhotos)
    .where(eq(reportPhotos.id, photoId))
    .limit(1);

  if (photo.length === 0) {
    throw new Error("NOT_FOUND");
  }

  const roles = await getRoles(requesterId);
  const isFarmer = roles.includes("farmer");
  const isOffice = roles.includes("office");
  const isScientist = roles.includes("scientist");
  const isAdmin = roles.includes("admin");

  // Only allow deletion if report is not yet under review
  if (r.status === "under_review") {
    throw new Error("CANNOT_DELETE_AFTER_REVIEW");
  }

  // Authorization checks
  if (isFarmer) {
    const farmer = await db
      .select({ id: farmers.id })
      .from(farmers)
      .where(eq(farmers.userId, requesterId))
      .limit(1);

    if (farmer.length === 0 || farmer[0].id !== r.farmerId) {
      throw new Error("FORBIDDEN");
    }
  } else if (isOffice) {
    const profile = await db
      .select({ districtId: staffProfiles.districtId })
      .from(staffProfiles)
      .where(eq(staffProfiles.userId, requesterId))
      .limit(1);

    if (profile.length === 0 || r.districtId !== profile[0].districtId) {
      throw new Error("FORBIDDEN");
    }
  } else if (!isScientist && !isAdmin) {
    throw new Error("FORBIDDEN");
  }

  await db.delete(reportPhotos).where(eq(reportPhotos.id, photoId));
}
