import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  numeric,
  varchar,
  smallint,
  check,
  index,
  jsonb,
  date,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { user } from "./auth-schema";

/* ---------- enums ---------- */
export const languageEnum = pgEnum("language", ["ne", "en"]);
export const officeLevelEnum = pgEnum("office_level", [
  "npprc",
  "district",
  "municipal",
  "sub_office",
  "other",
]);
export const muniTypeEnum = pgEnum("municipality_type", [
  "metropolitan",
  "sub_metropolitan",
  "municipality",
  "rural_municipality",
]);
export const farmerStatusEnum = pgEnum("farmer_status", ["active", "inactive"]);
export const pathogenTypeEnum = pgEnum("pathogen_type", [
  "fungus",
  "bacterium",
  "virus",
  "nematode",
  "other",
  "unknown",
]);
export const severityEnum = pgEnum("report_severity", [
  "low",
  "moderate",
  "high",
  "unknown",
]);
export const channelEnum = pgEnum("report_channel", [
  "web",
  "sms",
  "office_assisted",
]);
export const reportStatusEnum = pgEnum("report_status", [
  "submitted",
  "under_review",
  "sample_requested",
  "resolved",
  "closed",
]);
export const testTypeEnum = pgEnum("test_type", [
  "conventional",
  "molecular",
  "both",
]);
export const sampleStatusEnum = pgEnum("sample_status", [
  "registered",
  "in_transit",
  "received",
  "testing",
  "result_ready",
  "released",
  "rejected",
]);
export const queryStatusEnum = pgEnum("query_status", [
  "open",
  "answered",
  "closed",
]);
export const appRole = pgEnum("app_role", [
  "farmer",
  "office",
  "lab",
  "scientist",
  "admin",
]);
const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/* ---------- reference and organization ---------- */
export const districts = pgTable("districts", {
  id: integer("district_id").primaryKey().generatedAlwaysAsIdentity(),
  nameEn: varchar("name_en", { length: 80 }).notNull().unique(),
  nameNe: varchar("name_ne", { length: 80 }),
  province: varchar("province", { length: 60 }).notNull(),
});

export const municipalities = pgTable("municipalities", {
  id: integer("municipality_id").primaryKey().generatedAlwaysAsIdentity(),
  districtId: integer("district_id")
    .notNull()
    .references(() => districts.id),
  nameEn: varchar("name_en", { length: 100 }).notNull(),
  nameNe: varchar("name_ne", { length: 100 }),
  type: muniTypeEnum("type").notNull(),
});

export const agriOffices = pgTable("agri_offices", {
  id: integer("office_id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 150 }).notNull(),
  level: officeLevelEnum("office_level").notNull(),
  districtId: integer("district_id")
    .notNull()
    .references(() => districts.id),
  municipalityId: integer("municipality_id").references(
    () => municipalities.id,
  ),
  phone: varchar("phone", { length: 20 }),
  whatsappNo: varchar("whatsapp_no", { length: 20 }),
  email: varchar("email", { length: 150 }),
  address: varchar("address", { length: 255 }),
  isActive: boolean("is_active").notNull().default(true),
});

/* ---------- people ---------- */
export const staffProfiles = pgTable("staff_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  officeId: integer("office_id").references(() => agriOffices.id),
  districtId: integer("district_id").references(() => districts.id),
  ...timestamps,
});
export const userRoles = pgTable("user_roles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  roles: appRole("role").notNull(),
});
export const farmers = pgTable(
  "farmers",
  {
    id: integer("farmer_id").primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id")
      .unique()
      .references(() => user.id, { onDelete: "set null" }),
    fullName: varchar("full_name", { length: 120 }).notNull(),
    phone: varchar("phone", { length: 20 }).notNull(),
    districtId: integer("district_id")
      .notNull()
      .references(() => districts.id),
    municipalityId: integer("municipality_id").references(
      () => municipalities.id,
    ),
    wardNo: smallint("ward_no"),
    language: languageEnum("preferred_language").notNull().default("ne"),
    smsOptIn: boolean("sms_opt_in").notNull().default(true),
    registeredBy: text("registered_by").references(() => user.id),
    status: farmerStatusEnum("status").notNull().default("active"),
    ...timestamps,
  },
  (t) => [
    index("ix_farmers_phone").on(t.phone),
    index("ix_farmers_location").on(t.districtId, t.municipalityId),
  ],
);

/* ---------- crops and diseases ---------- */
export const crops = pgTable("crops", {
  id: integer("crop_id").primaryKey().generatedAlwaysAsIdentity(),
  nameEn: varchar("name_en", { length: 80 }).notNull().unique(),
  nameNe: varchar("name_ne", { length: 80 }),
  scientificName: varchar("scientific_name", { length: 80 }),
  category: varchar("category"),
  season: varchar("season"),
  content: jsonb("content"),
  isActive: boolean("is_active").notNull().default(true),
});

export const cropPhotos = pgTable(
  "crop_photos",
  {
    cropId: integer("crop_id")
      .notNull()
      .references(() => crops.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    fileSize: integer("file_size"),
    fileId: text("file_id"),
  },
  (t) => [primaryKey({ columns: [t.cropId, t.url] })],
);

export const diseases = pgTable("diseases", {
  id: integer("disease_id").primaryKey().generatedAlwaysAsIdentity(),
  nameEn: varchar("name_en", { length: 150 }).notNull().unique(),
  nameNe: varchar("name_ne", { length: 150 }),
  pathogenName: varchar("pathogen_name", { length: 150 }),
  pathogenType: pathogenTypeEnum("pathogen_type").notNull().default("unknown"),
  symptoms: text("symptoms"),
  treatment: text("treatment"),
  content: jsonb("description"),
  isActive: boolean("is_active").notNull().default(true),
});

export const diseasePhotos = pgTable(
  "disease_photos",
  {
    diseaseId: integer("disease_id")
      .notNull()
      .references(() => diseases.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    fileSize: integer("file_size"),
    fileId: text("file_id"),
  },
  (t) => [primaryKey({ columns: [t.diseaseId, t.url] })],
);

export const cropDiseases = pgTable(
  "crop_diseases",
  {
    cropId: integer("crop_id")
      .notNull()
      .references(() => crops.id),
    diseaseId: integer("disease_id")
      .notNull()
      .references(() => diseases.id),
    description: text("description"),
  },
  (t) => [primaryKey({ columns: [t.cropId, t.diseaseId] })],
);

export const cropDiseasePhotos = pgTable(
  "crop_disease_photos",
  {
    cropId: integer("crop_id")
      .notNull()
      .references(() => crops.id, { onDelete: "cascade" }),
    diseaseId: integer("disease_id")
      .notNull()
      .references(() => diseases.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    fileSize: integer("file_size"),
    fileId: text("file_id"),
  },
  (t) => [primaryKey({ columns: [t.cropId, t.diseaseId, t.url] })],
);

/* ---------- reports ---------- */
export const diseaseReports = pgTable(
  "disease_reports",
  {
    id: integer("report_id").primaryKey().generatedAlwaysAsIdentity(),
    reportCode: varchar("report_code", { length: 20 }).unique(),

    createdBy: text("entered_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    cropId: integer("crop_id")
      .notNull()
      .references(() => crops.id, { onDelete: "restrict" }),
    suspectedDiseaseId: integer("suspected_disease_id").references(
      () => diseases.id,
      { onDelete: "set null" },
    ),

    symptomsText: text("symptoms_text").notNull(),
    severity: severityEnum("severity").notNull().default("unknown"),
    observedOn: date("observed_on", { mode: "string" }).notNull(),

    districtId: integer("district_id")
      .notNull()
      .references(() => districts.id, { onDelete: "restrict" }),
    municipalityId: integer("municipality_id").references(
      () => municipalities.id,
      { onDelete: "restrict" },
    ),
    wardNo: smallint("ward_no"),
    latitude: numeric("latitude", { precision: 9, scale: 6, mode: "number" }),
    longitude: numeric("longitude", { precision: 9, scale: 6, mode: "number" }),

    channel: channelEnum("channel").notNull().default("web"),
    status: reportStatusEnum("status").notNull().default("submitted"),
    assignedTo: text("assigned_to").references(() => user.id, {
      onDelete: "set null",
    }),
    resolutionNote: text("resolution_note"),
    ...timestamps,
  },
  (t) => [
    index("disease_reports_status_idx").on(t.status),
    index("disease_reports_district_idx").on(t.districtId),
    index("disease_reports_crop_idx").on(t.cropId),
    index("disease_reports_observed_on_idx").on(t.observedOn),
    index("disease_reports_created_by_idx").on(t.createdBy),
    index("disease_reports_assigned_to_idx").on(t.assignedTo),
    check("ward_no_range", sql`${t.wardNo} IS NULL OR ${t.wardNo} BETWEEN 1 AND 100`),
    check(
      "lat_lng_together",
      sql`(${t.latitude} IS NULL) = (${t.longitude} IS NULL)`,
    ),
  ],
);
export const reportPhotos = pgTable("report_photos", {
  fileId: text("file_id").primaryKey(),
  reportId: integer("report_id")
    .notNull()
    .references(() => diseaseReports.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  caption: text("caption"),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/* ---------- samples and results ---------- */
export const samples = pgTable(
  "samples",
  {
    id: integer("sample_id").primaryKey().generatedAlwaysAsIdentity(),
    sampleCode: varchar("sample_code", { length: 20 }).notNull().unique(),
    reportId: integer("report_id").references(() => diseaseReports.id),
    farmerId: integer("farmer_id").references(() => farmers.id),
    cropId: integer("crop_id")
      .notNull()
      .references(() => crops.id),
    submittedBy: text("submitted_by")
      .notNull()
      .references(() => user.id),
    originDistrictId: integer("origin_district_id")
      .notNull()
      .references(() => districts.id),
    originMuniId: integer("origin_muni_id").references(() => municipalities.id),
    latitude: numeric("latitude", { precision: 9, scale: 6 }),
    longitude: numeric("longitude", { precision: 9, scale: 6 }),
    collectedOn: timestamp("collected_on", { withTimezone: true }).notNull(),
    dispatchedOn: timestamp("dispatched_on", { withTimezone: true }),
    receivedAt: timestamp("received_at", { withTimezone: true }),
    receivedBy: text("received_by").references(() => user.id),
    testType: testTypeEnum("test_type").notNull().default("conventional"),
    status: sampleStatusEnum("status").notNull().default("registered"),
    rejectionReason: varchar("rejection_reason", { length: 255 }),
    ...timestamps,
  },
  (t) => [index("ix_samples_status").on(t.status, t.collectedOn)],
);

export const sampleStatusHistory = pgTable(
  "sample_status_history",
  {
    id: integer("history_id").primaryKey().generatedAlwaysAsIdentity(),
    sampleId: integer("sample_id")
      .notNull()
      .references(() => samples.id),
    oldStatus: sampleStatusEnum("old_status"),
    newStatus: sampleStatusEnum("new_status").notNull(),
    changedBy: text("changed_by")
      .notNull()
      .references(() => user.id),
    note: varchar("note", { length: 255 }),
    changedAt: timestamp("changed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("ix_hist_sample").on(t.sampleId, t.changedAt)],
);

export const labResults = pgTable(
  "lab_results",
  {
    id: integer("result_id").primaryKey().generatedAlwaysAsIdentity(),
    sampleId: integer("sample_id")
      .notNull()
      .unique()
      .references(() => samples.id),
    diseaseId: integer("disease_id").references(() => diseases.id),
    findingText: text("finding_text").notNull(),
    method: testTypeEnum("test_type").notNull(),
    recommendation: text("recommendation"),
    reportFile: varchar("report_file", { length: 255 }),
    enteredBy: text("entered_by")
      .notNull()
      .references(() => user.id),
    verifiedBy: text("verified_by").references(() => user.id),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    releasedBy: text("released_by").references(() => user.id),
    releasedAt: timestamp("released_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    check(
      "chk_results_release",
      sql`${t.releasedAt} IS NULL OR ${t.verifiedAt} IS NOT NULL`,
    ),
  ],
);

/* ---------- queries ---------- */
export const queries = pgTable("queries", {
  id: integer("query_id").primaryKey().generatedAlwaysAsIdentity(),
  farmerId: integer("farmer_id")
    .notNull()
    .references(() => farmers.id),
  createdBy: text("created_by")
    .notNull()
    .references(() => user.id),
  reportId: integer("report_id").references(() => diseaseReports.id),
  cropId: integer("crop_id").references(() => crops.id),
  subject: varchar("subject", { length: 200 }).notNull(),
  status: queryStatusEnum("status").notNull().default("open"),
  ...timestamps,
});

export const queryMessages = pgTable("query_messages", {
  id: integer("message_id").primaryKey().generatedAlwaysAsIdentity(),
  queryId: integer("query_id")
    .notNull()
    .references(() => queries.id, { onDelete: "cascade" }),
  senderId: text("sender_id")
    .notNull()
    .references(() => user.id),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
