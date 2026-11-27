import { z } from "zod";

export const severitySchema = z.enum(["low", "moderate", "high", "unknown"]);
export const reportStatusSchema = z.enum([
  "submitted",
  "under_review",
  "sample_requested",
  "resolved",
  "closed",
]);
export const channelSchema = z.enum(["web", "sms", "office_assisted"]);

export const reportPhotoSchema = z.object({
  fileId: z.string().min(1),
  url: z.url().max(255),
  caption: z.string().trim().max(200).nullish(),
});
export type ReportPhoto = z.infer<typeof reportPhotoSchema>;

const optionalNumber = (s: z.ZodNumber) =>
  z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), s.optional());

export const submitReportFormSchema = z
  .object({
    cropId: z.number().int().positive(),
    suspectedDiseaseId: optionalNumber(z.number().int().positive()),
    symptomsText: z
      .string()
      .trim()
      .min(1, "Symptoms are required")
      .max(2000, "Keep it under 2000 characters"),
    severity: severitySchema,
    observedOn: z.iso.date("Pick a valid date"),
    districtId: z.number().int().positive(),
    municipalityId: optionalNumber(z.number().int().positive()),
    wardNo: optionalNumber(z.number().int().min(1).max(100)),
    latitude: optionalNumber(z.number().min(-90).max(90)),
    longitude: optionalNumber(z.number().min(-180).max(180)),
    photos: z.array(reportPhotoSchema).max(6).default([]),
  })
  .refine(
    (d) => (d.latitude === undefined) === (d.longitude === undefined),
    { message: "Provide both latitude and longitude", path: ["latitude"] },
  )
  .refine((d) => d.observedOn <= new Date().toISOString().slice(0, 10), {
    message: "Date can't be in the future",
    path: ["observedOn"],
  });
export type SubmitReportData = z.infer<typeof submitReportFormSchema>;

export const submitReportArgsSchema = z.object({
  data: submitReportFormSchema,
  requesterId: z.string().min(1),
  channel: channelSchema.default("web"),
});

export const submitReportResultSchema = z.object({
  reportId: z.number().int(),
  reportCode: z.string().nullable(),
});
export type SubmitReportResult = z.infer<typeof submitReportResultSchema>;

export const reportFiltersSchema = z.object({
  search: z.string().trim().optional(),
  cropId: z.coerce.number().int().positive().optional(),
  districtId: z.coerce.number().int().positive().optional(),
  status: reportStatusSchema.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  requesterId: z.string().optional(),
  assigneeId:z.string().nullish(),
});
export type ReportFilters = z.infer<typeof reportFiltersSchema>;

export const reportListItemSchema = z.object({
  reportId: z.number().int(),
  reportCode: z.string().nullable(),
  farmerId: z.number().int().optional(),
  farmerName: z.string(),
  cropNameEn: z.string().nullable(),
  cropNameNe: z.string().nullable(),
  symptomsText: z.string(),
  severity: severitySchema,
  observedOn: z.string(),
  districtNameEn: z.string().nullable(),
  status: reportStatusSchema,
  channel: channelSchema,
  createdAt: z.date(),
  photoCount: z.number().int(),
  sampleStatus: z.string().nullable(),
});
export type ReportListItem = z.infer<typeof reportListItemSchema>;

export const reportListResultSchema = z.object({
  data: z.array(reportListItemSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});
export type ReportListResult = z.infer<typeof reportListResultSchema>;

export const getReportArgsSchema = z.object({
  requesterId: z.string().min(1),
  reportId: z.coerce.number().int().positive(),
});



export const releasedResultSchema = z.object({
  findingText: z.string().optional(),
  recommendation: z.string().nullable().optional(),
  releasedAt: z.date().nullable().optional(),
  diseaseNameEn: z.string().nullable().optional(),
});

export const reportDetailSchema = reportListItemSchema
  .omit({ photoCount: true, sampleStatus: true })
  .extend({
    municipalityNameEn: z.string().nullable(),
    wardNo: z.number().int().nullable(),
    latitude: z.number().nullable(),
    longitude: z.number().nullable(),
    assignedTo: z
      .object({ userId: z.string(), name: z.string() })
      .nullable(),
    resolutionNote: z.string().nullable(),
    releasedResult: releasedResultSchema.nullable(),
    photos: z.array(reportPhotoSchema),
  });
export type ReportDetail = z.infer<typeof reportDetailSchema>;


export const updateStatusSchema = z
  .object({
    status: reportStatusSchema,
    assignedTo: z.string().min(1).optional(),
    resolutionNote: z.string().trim().optional(),
  })
  .refine((d) => d.status !== "resolved" || !!d.resolutionNote, {
    message: "Resolution note is required when resolving a report",
    path: ["resolutionNote"],
  });
export type UpdateStatusData = z.infer<typeof updateStatusSchema>;

export const updateReportStatusArgsSchema = z.object({
  requesterId: z.string().min(1),
  reportId: z.coerce.number().int().positive(),
  data: updateStatusSchema,
});
