import { and, count, desc, eq, gte, ilike, isNotNull, isNull, lte, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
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
  staffProfiles,
} from "@/lib/db/schema/business-schema";
import { user } from "@/lib/db/schema/auth-schema";
import { getDistrictScope, getRoles, getSession, getYourDistrict, getYourRoles, requireDistrictScope } from "@/lib/auth/session";
import { generateReportCode } from "@/server/rules/codes";
import { SubmitReportData, SubmitReportResult, submitReportFormSchema,type ReportFilters,type ReportListResult,type ReportDetail, reportFiltersSchema, UpdateReportInput, updateReportSchema } from "../validators/report-form-schema";
import { isValidReportTransition } from "../rules/report-transitions";

function toDateString(value: Date | string): string {
  if (typeof value === "string") {
    return value.slice(0, 10);
  }
  return value.toISOString().slice(0, 10);
}

export async function submitReport(
  rawData: SubmitReportData,
  requesterId: string,
  channel: "web" | "sms" | "office_assisted" = "web",
): Promise<SubmitReportResult> {
  const data = submitReportFormSchema.parse(rawData);

  const roles = await getRoles(requesterId);
  const isFarmer = roles.includes("farmer");
  const isOffice = roles.includes("office");
  const isAdmin = roles.includes("admin");

  if (!isFarmer && !isOffice && !isAdmin) throw new Error("FORBIDDEN");

  if (isFarmer && !isAdmin) {
    const [farmer] = await db
      .select({ id: farmers.id })
      .from(farmers)
      .where(eq(farmers.userId, requesterId))
      .limit(1);
    if (!farmer) throw new Error("NO_FARMER_PROFILE");
  }

  if (isOffice && !isAdmin) {
    await requireDistrictScope(requesterId, data.districtId);
  }

  const [crop] = await db
    .select({ id: crops.id })
    .from(crops)
    .where(eq(crops.id, data.cropId))
    .limit(1);
  if (!crop) throw new Error("CROP_NOT_FOUND");

  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(diseaseReports)
      .values({
        cropId: data.cropId,
        suspectedDiseaseId: data.suspectedDiseaseId,
        symptomsText: data.symptomsText,
        severity: data.severity,
        observedOn: data.observedOn,
        districtId: data.districtId,
        municipalityId: data.municipalityId,
        wardNo: data.wardNo,
        latitude: data.latitude,
        longitude: data.longitude,
        channel,
        status: "submitted",
        createdBy:requesterId,
      })
      .returning({ reportId: diseaseReports.id });

    const reportCode = generateReportCode(row.reportId);

    await tx
      .update(diseaseReports)
      .set({ reportCode })
      .where(eq(diseaseReports.id, row.reportId));
    data.photos.map(async(p) => {
      await tx.insert(reportPhotos).values({
        fileId: p.fileId,
        url: p.url,
        caption: p.caption,
        reportId:row.reportId
      })
    })
    return { reportId: row.reportId, reportCode };
  });
}



async function updateReport({
  reportId,
  rawData,
}: {
    reportId: number,
    rawData:Partial<UpdateReportInput>
  }) {
  const parsed = updateReportSchema.safeParse(rawData)
  if (!parsed.success) throw new Error("You sent wrong data")
  const data = parsed.data
  const updateData: Partial<typeof diseaseReports.$inferInsert> = {};
  if (data.status !== undefined) {
    updateData.status = data.status;
  }

  if (data.severity !== undefined) {
    updateData.severity = data.severity;
  }

  if (data.assignedTo !== undefined) {
    updateData.assignedTo = data.assignedTo;
  }

  if (data.resolutionNote !== undefined) {
    updateData.resolutionNote = data.resolutionNote;
  }
  const [updatedReport] = await db
    .update(diseaseReports)
    .set(updateData)
    .where(eq(diseaseReports.id, reportId))
    .returning();

  if (!updatedReport) {
    throw new Error("Failed to update report")
  }

  return {
    success: true as const,
    data: updatedReport,
  };
}

export async function updateStatus({ reportId, newStatus }: {
  reportId: number,
  newStatus:UpdateReportInput['status']
}) {
  if(!newStatus) throw new Error("No status sent")
  const [existingReport] = await db
      .select()
      .from(diseaseReports)
      .where(eq(diseaseReports.id, reportId))
    .limit(1);
  if (!existingReport) throw new Error("No report exists")
  const [role] = await getYourRoles()
  const valid = role === 'scientist' || role === 'admin'
  if (!valid) throw new Error("FORBIDDEN")
  const currentstatus = existingReport.status
  if (!isValidReportTransition(currentstatus, newStatus)) throw new Error("You cant transition from the current state to desired state")
  return await updateReport({
    reportId: reportId,
    rawData: {
      status:newStatus
    }
  })
}

export async function updateReportSeverity({ reportId, newSeverity }: {
  reportId: number,
  newSeverity:UpdateReportInput['severity']
}) {
  if(!newSeverity) throw new Error("No status sent")
  const [existingReport] = await db
      .select()
      .from(diseaseReports)
      .where(eq(diseaseReports.id, reportId))
    .limit(1);
  if (!existingReport) throw new Error("No report exists")
  const [role] = await getYourRoles()
  const valid = role === 'scientist' || role === 'admin'
  if (!valid) throw new Error("FORBIDDEN")
  const currentSeverity = existingReport.severity
  if(currentSeverity === newSeverity) throw new Error("Same severity as before")
  return await updateReport({
    reportId: reportId,
    rawData: {
      severity:newSeverity
    }
  })
}

export async function updateReportAssignee({ reportId, assigneeId }: {
  reportId: number,
  assigneeId:UpdateReportInput['assignedTo']
}) {
  if(!assigneeId) throw new Error("No assigneeId sent")
  const [existingReport] = await db
      .select()
      .from(diseaseReports)
      .where(eq(diseaseReports.id, reportId))
    .limit(1);
  if (!existingReport) throw new Error("No report exists")
  const [role] = await getYourRoles()
  const valid = role === 'scientist' || role === 'admin' || role === 'office'
  if (!valid) throw new Error("FORBIDDEN")
  if (existingReport.assignedTo) throw new Error("Already assigned to somebody")
  return await updateReport({
    reportId: reportId,
    rawData: {
      assignedTo:assigneeId
    }
  })
}

export async function updateReportDisease({ reportId, suspecetedDiseaseId }: {
  reportId: number,
  suspecetedDiseaseId:UpdateReportInput['suspectedDiseaseId']
}) {
  if (!suspecetedDiseaseId) throw new Error("No suspecetedDiseaseId sent")
  if(!suspecetedDiseaseId) throw new Error("No assigneeId sent")
  const [existingReport] = await db
      .select()
      .from(diseaseReports)
      .where(eq(diseaseReports.id, reportId))
    .limit(1);
  if (!existingReport) throw new Error("No report exists")
  const [role] = await getYourRoles()
  const valid = role === 'scientist' || role === 'admin'
  if (!valid) throw new Error("FORBIDDEN")
  if (existingReport.suspectedDiseaseId === suspecetedDiseaseId) throw new Error("Same suspected disease as before")
  return await updateReport({
    reportId: reportId,
    rawData: {
      suspectedDiseaseId:suspecetedDiseaseId
    }
  })
}

export async function updateResolutionNote({ reportId, resolutionNote }: {
  reportId: number,
  resolutionNote:UpdateReportInput['resolutionNote']
}) {
  if (!resolutionNote) throw new Error("No suspecetedDiseaseId sent")
  const [existingReport] = await db
      .select()
      .from(diseaseReports)
      .where(eq(diseaseReports.id, reportId))
    .limit(1);
  if (!existingReport) throw new Error("No report exists")
  const [role] = await getYourRoles()
  const valid = role === 'scientist' || role === 'admin'
  if (!valid) throw new Error("FORBIDDEN")
  return await updateReport({
    reportId: reportId,
    rawData: {
      resolutionNote:resolutionNote
    }
  })
}

async function listReports(
  rawFilters: Partial<ReportFilters> = {},
): Promise<ReportListResult> {
  const filters = reportFiltersSchema.parse(rawFilters);
  const { page, pageSize } = filters;
  const offset = (page - 1) * pageSize;

  const conditions = [];
  if (filters.cropId) conditions.push(eq(diseaseReports.cropId, filters.cropId));
  if (filters.districtId)
    conditions.push(eq(diseaseReports.districtId, filters.districtId));
  if (filters.status) conditions.push(eq(diseaseReports.status, filters.status));
  if (filters.from) {
    conditions.push(gte(diseaseReports.observedOn, toDateString(filters.from)));
  }
  if (filters.to) {
    conditions.push(lte(diseaseReports.observedOn, toDateString(filters.to)));
  }
  if (filters.search)
    conditions.push(ilike(diseaseReports.symptomsText, `%${filters.search}%`));
  if (filters.requesterId)
    conditions.push(eq(diseaseReports.createdBy, filters.requesterId));
  if (filters.assigneeId) conditions.push(eq(diseaseReports.assignedTo, filters.assigneeId))
    else if (filters.assigneeId === null) conditions.push(isNull(diseaseReports.assignedTo))
  const whereClause = conditions.length ? and(...conditions) : undefined;

  const [{ total }] = await db
    .select({ total: count() })
    .from(diseaseReports)
    .where(whereClause);

  const rows = await db
    .select({
      reportId: diseaseReports.id,
      reportCode: diseaseReports.reportCode,
      farmerName: farmers.fullName,
      symptomsText: diseaseReports.symptomsText,
      severity: diseaseReports.severity,
      observedOn: diseaseReports.observedOn,
      status: diseaseReports.status,
      channel: diseaseReports.channel,
      createdAt: diseaseReports.createdAt,
      cropNameEn: crops.nameEn,
      cropNameNe: crops.nameNe,
      districtNameEn: districts.nameEn,
      photoCount: sql<number>`(
        select count(*)::int from ${reportPhotos}
        where ${reportPhotos.reportId} = ${diseaseReports.id}
      )`.mapWith(Number),
      sampleStatus: sql<string | null>`(
        select ${samples.status} from ${samples}
        where ${samples.reportId} = ${diseaseReports.id}
        order by ${samples.createdAt} desc limit 1
      )`,
    })
    .from(diseaseReports)
    .leftJoin(farmers, eq(farmers.userId, diseaseReports.createdBy))
    .leftJoin(crops, eq(diseaseReports.cropId, crops.id))
    .leftJoin(districts, eq(diseaseReports.districtId, districts.id))
    .where(whereClause)
    .orderBy(desc(diseaseReports.observedOn))
    .limit(pageSize)
    .offset(offset);

  return {
    data: rows.map((r) => ({
      ...r,
      farmerName: r.farmerName ?? "Unknown",
      photoCount: r.photoCount ?? 0,
      sampleStatus: r.sampleStatus ?? null,
    })),
    page,
    pageSize,
    total: Number(total),
    totalPages: Math.ceil(Number(total) / pageSize),
  };
}

export async function getYourReportList(
  filters: Partial<ReportFilters> = {},
): Promise<ReportListResult> {
  const session = await getSession()
  if (!session) throw new Error("UNAUTHORIZED")
  const requesterId =session.user.id
  return listReports({ ...filters, requesterId });
}

export async function getReport(
  reportId: number,
): Promise<ReportDetail | null> {
  const session = await getSession()
  if (!session) throw new Error("UNAUTHORIZED")

  const assignee = alias(user, "assignee");

  const [row] = await db
    .select({
      report: diseaseReports,
      cropNameEn: crops.nameEn,
      cropNameNe: crops.nameNe,
      districtNameEn: districts.nameEn,
      municipalityNameEn: municipalities.nameEn,
      assigneeId: assignee.id,
      assigneeName: assignee.name,
      cropId:crops.id
    })
    .from(diseaseReports)
    .leftJoin(crops, eq(crops.id, diseaseReports.cropId))
    .leftJoin(districts, eq(districts.id, diseaseReports.districtId))
    .leftJoin(municipalities, eq(municipalities.id, diseaseReports.municipalityId))
    .leftJoin(assignee, eq(assignee.id, diseaseReports.assignedTo))
    .where(eq(diseaseReports.id, reportId))
    .limit(1);
  if (!row) return null;
  const r = row.report;

  const roles = await getRoles(session.user.id);
  const canSeeAll =
    roles.includes("admin") ||
    roles.includes("scientist") ||
    roles.includes("lab");

  if (!canSeeAll) {
    let allowed = false;

    if (roles.includes("farmer") && r.createdBy === session.user.id) {
      allowed = true;
    }

    if (!allowed && roles.includes("office")) {
      const [profile] = await db
        .select({ districtId: staffProfiles.districtId })
        .from(staffProfiles)
        .where(eq(staffProfiles.userId, session.user.id))
        .limit(1);

      allowed =
        r.createdBy === session.user.id ||
        (!!profile && profile.districtId === r.districtId);
    }

    if (!allowed) throw new Error("FORBIDDEN");
  }

  const [photos,[creator]] = await Promise.all([db
    .select({
      fileId: reportPhotos.fileId,
      url: reportPhotos.url,
      caption: reportPhotos.caption,
    })
    .from(reportPhotos)
    .where(eq(reportPhotos.reportId, reportId))
    .orderBy(reportPhotos.uploadedAt),
    db
      .select()
      .from(user)
      .where(eq(user.id, row.report.createdBy))
      .limit(1)
  ])
  let releasedResult: ReportDetail["releasedResult"] = null;
  if (r.status === "resolved") {
    const [res] = await db
      .select({
        findingText: labResults.findingText,
        recommendation: labResults.recommendation,
        releasedAt: labResults.releasedAt,
        diseaseNameEn: diseases.nameEn,
      })
      .from(samples)
      .innerJoin(labResults, eq(labResults.sampleId, samples.id))
      .leftJoin(diseases, eq(diseases.id, labResults.diseaseId))
      .where(and(eq(samples.reportId, reportId), isNotNull(labResults.releasedAt)))
      .limit(1);

    if (res) releasedResult = res;
  }

  return {
    reportId: r.id,
    reportCode: r.reportCode,
    farmerName: creator.name ?? "Unknown",
    cropNameEn: row.cropNameEn ?? null,
    cropNameNe: row.cropNameNe ?? null,
    symptomsText: r.symptomsText,
    severity: r.severity,
    observedOn: r.observedOn,
    districtNameEn: row.districtNameEn ?? null,
    municipalityNameEn: row.municipalityNameEn ?? null,
    wardNo: r.wardNo,
    latitude: r.latitude,
    longitude: r.longitude,
    status: r.status,
    channel: r.channel,
    assignedTo: row.assigneeId
      ? { userId: row.assigneeId, name: row.assigneeName ?? "Unknown" }
      : null,
    resolutionNote: r.resolutionNote,
    createdAt: r.createdAt,
    releasedResult,
    cropId:row.cropId,
    photos,
  };
}

export async function getAllReports(filters: Partial<ReportFilters>): Promise<ReportListResult>{
  const [role] = await getYourRoles()
  if (role === 'admin' || role === 'scientist') {
    return await listReports({
      ...filters,
    })
  }
  if (role === 'office') {
    const district=await getYourDistrict()
    if (!district) {
      throw new Error("UNAUTHORIZED")
    }
    return await listReports({
      ...filters,
      districtId:district
    })
  }
  return await getYourReportList()
}

export async function getUnreviewedReport(filters:Partial<ReportFilters>):Promise<ReportListResult> {
  const [[role],district] = await Promise.all([ getYourRoles(),getYourDistrict()])
  if (role === 'scientist' || role === 'admin') {
    return await listReports({
      ...filters,
      status: 'submitted',
      assigneeId:null
    })
  }
  if (role === 'office' || role === 'lab') {
    if (!district) {
      throw new Error("UNAUTHORIZED")
    }
    return await listReports({
      ...filters,
      status: 'submitted',
      districtId:district
    })
  } else {
    throw new Error("FORBIDDEN")
  }
}
export async function getResultsAwaitingRelease(filters:Partial<ReportFilters>):Promise<ReportListResult> {
  const session = await getSession()
  if(!session) throw new Error("UNAUTHORIZED")
  const [role] = await getRoles(session?.user.id)
  if (role !== 'scientist') throw new Error("FORBIDDEN")
  return await listReports({
    ...filters,
    status:'resolved',
    assigneeId:session.session.id
  })
}
