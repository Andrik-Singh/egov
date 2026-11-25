import { z } from "zod";

/** Common validation helpers. */
export const nepalPhoneSchema = z
  .string()
  .regex(
    /^\+9779[678]\d{8}$/,
    "Invalid Nepal mobile number (E.164 format: +9779XXXXXXXXX)",
  );
export const localPhoneFormSchema = z
  .string()
  .regex(
    /^9[6-8]\d{8}$/,
    "Enter a 10-digit mobile number starting with 96, 97 or 98",
  );
export const emailSchema = z.string().email("Invalid email address");
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters");
export const nonEmptyString = z.string().min(1, "Required");
export const optionalString = z.string().optional();
export const wardSchema = z.number().int().min(1).max(35).optional();
export const latitudeSchema = z.number().min(-90).max(90).optional();
export const longitudeSchema = z.number().min(-180).max(180).optional();

export const languageSchema = z.enum(["ne", "en"]);
export const farmerStatusSchema = z.enum(["active", "inactive"]);
export const officeLevelSchema = z.enum([
  "npprc",
  "district",
  "municipal",
  "sub_office",
  "other",
]);
export const muniTypeSchema = z.enum([
  "metropolitan",
  "sub_metropolitan",
  "municipality",
  "rural_municipality",
]);
export const pathogenTypeSchema = z
  .enum(["fungus", "bacterium", "virus", "nematode", "other", "unknown"])
  .default("unknown");
export const severitySchema = z.enum(["low", "moderate", "high", "unknown"]);
export const channelSchema = z.enum(["web", "sms", "office_assisted"]);
export const reportStatusSchema = z.enum([
  "submitted",
  "under_review",
  "sample_requested",
  "resolved",
  "closed",
]);
export const testTypeSchema = z.enum(["conventional", "molecular", "both"]);
export const sampleStatusSchema = z.enum([
  "registered",
  "in_transit",
  "received",
  "testing",
  "result_ready",
  "released",
  "rejected",
]);
export const queryStatusSchema = z.enum(["open", "answered", "closed"]);
export const appRoleSchema = z.enum([
  "farmer",
  "office",
  "lab",
  "scientist",
  "info",
  "admin",
]);

/** Profile update schema. */
export const profileUpdateSchema = z.object({
  name: nonEmptyString.optional(),
  phone: nepalPhoneSchema.optional(),
  districtId: z.number().int().positive().optional(),
  municipalityId: z.number().int().positive().optional(),
  wardNo: wardSchema,
  language: languageSchema.optional(),
  smsOptIn: z.boolean().optional(),
});

/** Farmer registration (office-assisted). */
export const farmerRegistrationSchema = z.object({
  fullName: nonEmptyString.max(120),
  phone: nepalPhoneSchema,
  districtId: z.number().int().positive(),
  municipalityId: z.number().int().positive().optional(),
  wardNo: wardSchema,
  language: languageSchema.default("ne"),
  smsOptIn: z.boolean().default(true),
});

/** Disease report submission. */
export const reportSubmissionSchema = z.object({
  cropId: z.number().int().positive(),
  suspectedDiseaseId: z.number().int().positive().optional(),
  symptomsText: nonEmptyString.max(5000),
  severity: severitySchema.default("unknown"),
  observedOn: z.coerce.date(),
  districtId: z.number().int().positive(),
  municipalityId: z.number().int().positive().optional(),
  wardNo: wardSchema,
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  channel: channelSchema.default("web"),
  farmerId: z.number().int().positive(), // For office-assisted, the farmer to submit for
});

/** Sample registration. */
export const sampleRegistrationSchema = z.object({
  reportId: z.number().int().positive().optional(),
  farmerId: z.number().int().positive().optional(),
  cropId: z.number().int().positive(),
  originDistrictId: z.number().int().positive(),
  originMuniId: z.number().int().positive().optional(),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  collectedOn: z.coerce.date(),
  testType: testTypeSchema.default("conventional"),
});

/** Sample status transition. */
export const sampleTransitionSchema = z
  .object({
    to: sampleStatusSchema,
    note: z.string().max(255).optional(),
    rejectionReason: z.string().max(255).optional(),
  })
  .refine(
    (data) => {
      if (data.to === "rejected" && !data.rejectionReason) {
        return false;
      }
      return true;
    },
    {
      message: "Rejection reason is required when rejecting a sample",
      path: ["rejectionReason"],
    },
  );

/** Lab result entry. */
export const labResultSchema = z.object({
  diseaseId: z.number().int().positive().optional(),
  findingText: nonEmptyString.max(10000),
  method: testTypeSchema,
  recommendation: z.string().max(10000).optional(),
});

/** Query creation. */
export const queryCreateSchema = z.object({
  farmerId: z.number().int().positive(),
  reportId: z.number().int().positive().optional(),
  cropId: z.number().int().positive().optional(),
  subject: nonEmptyString.max(200),
  body: nonEmptyString.max(10000),
});

/** Query message. */
export const queryMessageSchema = z.object({
  body: nonEmptyString.max(10000),
});

/** Notice/Advisory/Alert creation. */
export const noticeCreateSchema = z.object({
  type: z.enum(["notice", "advisory", "early_warning"]),
  title: nonEmptyString.max(200),
  body: nonEmptyString.max(10000),
  cropId: z.number().int().positive().optional(),
  districtId: z.number().int().positive().optional(),
  severity: z.enum(["info", "watch", "warning"]).default("info"),
  publishAt: z.coerce.date().optional(),
  expiresAt: z.coerce.date().optional(),
  sendSms: z.boolean().default(false),
});

/** Event creation. */
export const eventCreateSchema = z.object({
  title: nonEmptyString.max(200),
  description: z.string().max(5000).optional(),
  eventDate: z.coerce.date(),
  location: nonEmptyString.max(255).optional(),
});

/** Reference data schemas. */
export const districtCreateSchema = z.object({
  nameEn: nonEmptyString.max(80),
  nameNe: z.string().max(80).optional(),
  province: nonEmptyString.max(60),
});

export const municipalityCreateSchema = z.object({
  districtId: z.number().int().positive(),
  nameEn: nonEmptyString.max(100),
  nameNe: z.string().max(100).optional(),
  type: muniTypeSchema,
});

export const cropCreateSchema = z.object({
  nameEn: nonEmptyString.max(80),
  nameNe: z.string().max(80).optional(),
  scientificName: z.string().max(80).optional(),
  category: z.string().max(80).optional(),
  season: z.string().max(80).optional(),
});

export const diseaseCreateSchema = z.object({
  nameEn: nonEmptyString.max(150),
  nameNe: z.string().max(150).optional(),
  pathogenName: z.string().max(150).optional(),
  pathogenType: pathogenTypeSchema,
  description: z.string().max(5000).optional(),
});

export const officeCreateSchema = z.object({
  name: nonEmptyString.max(150),
  level: officeLevelSchema,
  districtId: z.number().int().positive(),
  municipalityId: z.number().int().positive().optional(),
  phone: z.string().max(20).optional(),
  whatsappNo: z.string().max(20).optional(),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().max(255).optional(),
});

/** Pagination schema. */
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

/** Date range filter. */
export const dateRangeSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

/** Report list filters. */
export const reportFiltersSchema = paginationSchema.extend({
  cropId: z.number().int().positive().optional(),
  districtId: z.number().int().positive().optional(),
  status: reportStatusSchema.optional(),
  ...dateRangeSchema.shape,
});

/** Report status update (scientist triage). */
export const reportStatusUpdateSchema = z
  .object({
    status: reportStatusSchema,
    assignedTo: z.string().optional(),
    resolutionNote: z.string().max(5000).optional(),
  })
  .refine(
    (data) => {
      if (data.status === "resolved" && !data.resolutionNote) {
        return false;
      }
      return true;
    },
    {
      message: "Resolution note is required when resolving a report",
      path: ["resolutionNote"],
    },
  );

/** Photo upload URL request. */
export const photoUploadUrlSchema = z.object({
  mimeType: z.enum(["image/jpeg", "image/png"]),
  fileSize: z.number().int().positive(),
});

/** Photo metadata save after upload. */
export const photoSaveSchema = z.object({
  storageKey: z.string().min(1),
  mimeType: z.enum(["image/jpeg", "image/png"]),
  fileSizeKb: z.number().int().positive(),
  caption: z.string().max(200).optional(),
});

/** Sample list filters. */
export const sampleFiltersSchema = paginationSchema.extend({
  status: sampleStatusSchema.optional(),
  districtId: z.number().int().positive().optional(),
  olderThanDays: z.coerce.number().int().positive().optional(),
});

/** Notice list filters. */
export const noticeFiltersSchema = paginationSchema.extend({
  cropId: z.number().int().positive().optional(),
  districtId: z.number().int().positive().optional(),
  type: z.enum(["notice", "advisory", "early_warning"]).optional(),
  includeExpired: z.coerce.boolean().default(false),
});

/** Staff management schemas (admin only). */
export const staffCreateSchema = z.object({
  email: emailSchema,
  name: nonEmptyString,
  password: passwordSchema,
  role: z.enum(["office", "lab", "scientist", "info", "admin"]),
  districtId: z.number().int().positive().optional(),
  officeId: z.number().int().positive().optional(),
  designation: optionalString,
});

export const staffUpdateSchema = z.object({
  role: z.enum(["office", "lab", "scientist", "info", "admin"]).optional(),
  districtId: z.number().int().positive().nullable().optional(),
  officeId: z.number().int().positive().nullable().optional(),
  designation: optionalString.nullable(),
});

export const staffPasswordResetSchema = z.object({
  newPassword: passwordSchema,
});

export const completeFarmerProfileSchema = z.object({
  fullName: nonEmptyString.max(120),
  districtId: z.number().int().positive(),
  municipalityId: z.number().int().positive().optional(),
  wardNo: wardSchema,
});

/** Staff list filters. */
export const staffFiltersSchema = paginationSchema.extend({
  search: z.string().optional(),
  role: appRoleSchema.optional(),
  districtId: z.number().int().positive().optional(),
  officeId: z.number().int().positive().optional(),
  banned: z.boolean().optional(),
});
