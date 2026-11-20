CREATE TYPE "app_role" AS ENUM('farmer', 'office', 'lab', 'scientist', 'info', 'admin');--> statement-breakpoint
CREATE TYPE "report_channel" AS ENUM('web', 'sms', 'office_assisted');--> statement-breakpoint
CREATE TYPE "farmer_status" AS ENUM('active', 'inactive');--> statement-breakpoint
CREATE TYPE "language" AS ENUM('ne', 'en');--> statement-breakpoint
CREATE TYPE "municipality_type" AS ENUM('metropolitan', 'sub_metropolitan', 'municipality', 'rural_municipality');--> statement-breakpoint
CREATE TYPE "office_level" AS ENUM('npprc', 'district', 'municipal', 'sub_office', 'other');--> statement-breakpoint
CREATE TYPE "pathogen_type" AS ENUM('fungus', 'bacterium', 'virus', 'nematode', 'other', 'unknown');--> statement-breakpoint
CREATE TYPE "query_status" AS ENUM('open', 'answered', 'closed');--> statement-breakpoint
CREATE TYPE "report_status" AS ENUM('submitted', 'under_review', 'sample_requested', 'resolved', 'closed');--> statement-breakpoint
CREATE TYPE "sample_status" AS ENUM('registered', 'in_transit', 'received', 'testing', 'result_ready', 'released', 'rejected');--> statement-breakpoint
CREATE TYPE "report_severity" AS ENUM('low', 'moderate', 'high', 'unknown');--> statement-breakpoint
CREATE TYPE "test_type" AS ENUM('conventional', 'molecular', 'both');--> statement-breakpoint
CREATE TABLE "agri_offices" (
	"office_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "agri_offices_office_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" varchar(150) NOT NULL,
	"office_level" "office_level" NOT NULL,
	"district_id" integer NOT NULL,
	"municipality_id" integer,
	"phone" varchar(20),
	"whatsapp_no" varchar(20),
	"email" varchar(150),
	"address" varchar(255),
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crop_disease_photos" (
	"crop_id" integer,
	"disease_id" integer,
	"url" text,
	"file_size" text,
	CONSTRAINT "crop_disease_photos_pkey" PRIMARY KEY("crop_id","disease_id","url")
);
--> statement-breakpoint
CREATE TABLE "crop_diseases" (
	"crop_id" integer,
	"disease_id" integer,
	"description" text,
	CONSTRAINT "crop_diseases_pkey" PRIMARY KEY("crop_id","disease_id")
);
--> statement-breakpoint
CREATE TABLE "crop_photos" (
	"crop_id" integer,
	"url" text,
	"file_size" text,
	CONSTRAINT "crop_photos_pkey" PRIMARY KEY("crop_id","url")
);
--> statement-breakpoint
CREATE TABLE "crops" (
	"crop_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "crops_crop_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name_en" varchar(80) NOT NULL UNIQUE,
	"name_ne" varchar(80),
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "disease_photos" (
	"disease_id" integer,
	"url" text,
	"file_size" text,
	CONSTRAINT "disease_photos_pkey" PRIMARY KEY("disease_id","url")
);
--> statement-breakpoint
CREATE TABLE "disease_reports" (
	"report_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "disease_reports_report_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"report_code" varchar(20) NOT NULL UNIQUE,
	"farmer_id" integer NOT NULL,
	"entered_by" text NOT NULL,
	"crop_id" integer NOT NULL,
	"suspected_disease_id" integer,
	"symptoms_text" text NOT NULL,
	"severity" "report_severity" DEFAULT 'unknown'::"report_severity" NOT NULL,
	"observed_on" timestamp with time zone NOT NULL,
	"district_id" integer NOT NULL,
	"municipality_id" integer,
	"ward_no" smallint,
	"latitude" numeric(9,6),
	"longitude" numeric(9,6),
	"channel" "report_channel" DEFAULT 'web'::"report_channel" NOT NULL,
	"status" "report_status" DEFAULT 'submitted'::"report_status" NOT NULL,
	"assigned_to" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_reports_lat" CHECK ("latitude" IS NULL OR "latitude" BETWEEN -90 AND 90),
	CONSTRAINT "chk_reports_lng" CHECK ("longitude" IS NULL OR "longitude" BETWEEN -180 AND 180)
);
--> statement-breakpoint
CREATE TABLE "diseases" (
	"disease_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "diseases_disease_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name_en" varchar(150) NOT NULL UNIQUE,
	"name_ne" varchar(150),
	"pathogen_name" varchar(150),
	"pathogen_type" "pathogen_type" DEFAULT 'unknown'::"pathogen_type" NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "districts" (
	"district_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "districts_district_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name_en" varchar(80) NOT NULL UNIQUE,
	"name_ne" varchar(80),
	"province" varchar(60) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "farmers" (
	"farmer_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "farmers_farmer_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text UNIQUE,
	"full_name" varchar(120) NOT NULL,
	"phone" varchar(20) NOT NULL,
	"district_id" integer NOT NULL,
	"municipality_id" integer,
	"ward_no" smallint,
	"preferred_language" "language" DEFAULT 'ne'::"language" NOT NULL,
	"sms_opt_in" boolean DEFAULT true NOT NULL,
	"registered_by" text,
	"status" "farmer_status" DEFAULT 'active'::"farmer_status" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lab_results" (
	"result_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "lab_results_result_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"sample_id" integer NOT NULL UNIQUE,
	"disease_id" integer,
	"finding_text" text NOT NULL,
	"test_type" "test_type" NOT NULL,
	"recommendation" text,
	"report_file" varchar(255),
	"entered_by" text NOT NULL,
	"verified_by" text,
	"verified_at" timestamp with time zone,
	"released_by" text,
	"released_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_results_release" CHECK ("released_at" IS NULL OR "verified_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "municipalities" (
	"municipality_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "municipalities_municipality_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"district_id" integer NOT NULL,
	"name_en" varchar(100) NOT NULL,
	"name_ne" varchar(100),
	"type" "municipality_type" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "queries" (
	"query_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "queries_query_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"farmer_id" integer NOT NULL,
	"created_by" text NOT NULL,
	"report_id" integer,
	"crop_id" integer,
	"subject" varchar(200) NOT NULL,
	"status" "query_status" DEFAULT 'open'::"query_status" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "query_messages" (
	"message_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "query_messages_message_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"query_id" integer NOT NULL,
	"sender_id" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "report_photos" (
	"photo_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "report_photos_photo_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"report_id" integer NOT NULL,
	"storage_key" varchar(255) NOT NULL,
	"mime_type" varchar(50) NOT NULL,
	"file_size_kb" integer NOT NULL,
	"caption" varchar(200),
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sample_status_history" (
	"history_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sample_status_history_history_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"sample_id" integer NOT NULL,
	"old_status" "sample_status",
	"new_status" "sample_status" NOT NULL,
	"changed_by" text NOT NULL,
	"note" varchar(255),
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "samples" (
	"sample_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "samples_sample_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"sample_code" varchar(20) NOT NULL UNIQUE,
	"report_id" integer,
	"farmer_id" integer,
	"crop_id" integer NOT NULL,
	"submitted_by" text NOT NULL,
	"origin_district_id" integer NOT NULL,
	"origin_muni_id" integer,
	"latitude" numeric(9,6),
	"longitude" numeric(9,6),
	"collected_on" timestamp with time zone NOT NULL,
	"dispatched_on" timestamp with time zone,
	"received_at" timestamp with time zone,
	"received_by" text,
	"test_type" "test_type" DEFAULT 'conventional'::"test_type" NOT NULL,
	"status" "sample_status" DEFAULT 'registered'::"sample_status" NOT NULL,
	"rejection_reason" varchar(255),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_profiles" (
	"user_id" text PRIMARY KEY,
	"office_id" integer,
	"district_id" integer,
	"designation" varchar(100),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_roles" (
	"user_id" text,
	"role" "app_role",
	"granted_by" text,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_roles_pkey" PRIMARY KEY("user_id","role")
);
--> statement-breakpoint
DROP TABLE "test";--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "phone_number_verified" boolean;--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN "role";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN "banned";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN "ban_reason";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN "ban_expires";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN "district";--> statement-breakpoint
ALTER TABLE "session" DROP COLUMN "impersonated_by";--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_phone_number_key" UNIQUE("phone_number");--> statement-breakpoint
CREATE INDEX "ix_reports_farmer" ON "disease_reports" ("farmer_id");--> statement-breakpoint
CREATE INDEX "ix_reports_status" ON "disease_reports" ("status","created_at");--> statement-breakpoint
CREATE INDEX "ix_farmers_phone" ON "farmers" ("phone");--> statement-breakpoint
CREATE INDEX "ix_farmers_location" ON "farmers" ("district_id","municipality_id");--> statement-breakpoint
CREATE INDEX "ix_hist_sample" ON "sample_status_history" ("sample_id","changed_at");--> statement-breakpoint
CREATE INDEX "ix_samples_status" ON "samples" ("status","collected_on");--> statement-breakpoint
CREATE INDEX "ix_user_roles_role" ON "user_roles" ("role");--> statement-breakpoint
ALTER TABLE "agri_offices" ADD CONSTRAINT "agri_offices_district_id_districts_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("district_id");--> statement-breakpoint
ALTER TABLE "agri_offices" ADD CONSTRAINT "agri_offices_hqr6dthlpRFa_fkey" FOREIGN KEY ("municipality_id") REFERENCES "municipalities"("municipality_id");--> statement-breakpoint
ALTER TABLE "crop_disease_photos" ADD CONSTRAINT "crop_disease_photos_crop_id_crops_crop_id_fkey" FOREIGN KEY ("crop_id") REFERENCES "crops"("crop_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "crop_disease_photos" ADD CONSTRAINT "crop_disease_photos_disease_id_diseases_disease_id_fkey" FOREIGN KEY ("disease_id") REFERENCES "diseases"("disease_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "crop_diseases" ADD CONSTRAINT "crop_diseases_crop_id_crops_crop_id_fkey" FOREIGN KEY ("crop_id") REFERENCES "crops"("crop_id");--> statement-breakpoint
ALTER TABLE "crop_diseases" ADD CONSTRAINT "crop_diseases_disease_id_diseases_disease_id_fkey" FOREIGN KEY ("disease_id") REFERENCES "diseases"("disease_id");--> statement-breakpoint
ALTER TABLE "crop_photos" ADD CONSTRAINT "crop_photos_crop_id_crops_crop_id_fkey" FOREIGN KEY ("crop_id") REFERENCES "crops"("crop_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "disease_photos" ADD CONSTRAINT "disease_photos_disease_id_diseases_disease_id_fkey" FOREIGN KEY ("disease_id") REFERENCES "diseases"("disease_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "disease_reports" ADD CONSTRAINT "disease_reports_farmer_id_farmers_farmer_id_fkey" FOREIGN KEY ("farmer_id") REFERENCES "farmers"("farmer_id");--> statement-breakpoint
ALTER TABLE "disease_reports" ADD CONSTRAINT "disease_reports_entered_by_user_id_fkey" FOREIGN KEY ("entered_by") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "disease_reports" ADD CONSTRAINT "disease_reports_crop_id_crops_crop_id_fkey" FOREIGN KEY ("crop_id") REFERENCES "crops"("crop_id");--> statement-breakpoint
ALTER TABLE "disease_reports" ADD CONSTRAINT "disease_reports_suspected_disease_id_diseases_disease_id_fkey" FOREIGN KEY ("suspected_disease_id") REFERENCES "diseases"("disease_id");--> statement-breakpoint
ALTER TABLE "disease_reports" ADD CONSTRAINT "disease_reports_district_id_districts_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("district_id");--> statement-breakpoint
ALTER TABLE "disease_reports" ADD CONSTRAINT "disease_reports_mU3O50P0GDP9_fkey" FOREIGN KEY ("municipality_id") REFERENCES "municipalities"("municipality_id");--> statement-breakpoint
ALTER TABLE "disease_reports" ADD CONSTRAINT "disease_reports_assigned_to_user_id_fkey" FOREIGN KEY ("assigned_to") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "farmers" ADD CONSTRAINT "farmers_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "farmers" ADD CONSTRAINT "farmers_district_id_districts_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("district_id");--> statement-breakpoint
ALTER TABLE "farmers" ADD CONSTRAINT "farmers_municipality_id_municipalities_municipality_id_fkey" FOREIGN KEY ("municipality_id") REFERENCES "municipalities"("municipality_id");--> statement-breakpoint
ALTER TABLE "farmers" ADD CONSTRAINT "farmers_registered_by_user_id_fkey" FOREIGN KEY ("registered_by") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "lab_results" ADD CONSTRAINT "lab_results_sample_id_samples_sample_id_fkey" FOREIGN KEY ("sample_id") REFERENCES "samples"("sample_id");--> statement-breakpoint
ALTER TABLE "lab_results" ADD CONSTRAINT "lab_results_disease_id_diseases_disease_id_fkey" FOREIGN KEY ("disease_id") REFERENCES "diseases"("disease_id");--> statement-breakpoint
ALTER TABLE "lab_results" ADD CONSTRAINT "lab_results_entered_by_user_id_fkey" FOREIGN KEY ("entered_by") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "lab_results" ADD CONSTRAINT "lab_results_verified_by_user_id_fkey" FOREIGN KEY ("verified_by") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "lab_results" ADD CONSTRAINT "lab_results_released_by_user_id_fkey" FOREIGN KEY ("released_by") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "municipalities" ADD CONSTRAINT "municipalities_district_id_districts_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("district_id");--> statement-breakpoint
ALTER TABLE "queries" ADD CONSTRAINT "queries_farmer_id_farmers_farmer_id_fkey" FOREIGN KEY ("farmer_id") REFERENCES "farmers"("farmer_id");--> statement-breakpoint
ALTER TABLE "queries" ADD CONSTRAINT "queries_created_by_user_id_fkey" FOREIGN KEY ("created_by") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "queries" ADD CONSTRAINT "queries_report_id_disease_reports_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "disease_reports"("report_id");--> statement-breakpoint
ALTER TABLE "queries" ADD CONSTRAINT "queries_crop_id_crops_crop_id_fkey" FOREIGN KEY ("crop_id") REFERENCES "crops"("crop_id");--> statement-breakpoint
ALTER TABLE "query_messages" ADD CONSTRAINT "query_messages_query_id_queries_query_id_fkey" FOREIGN KEY ("query_id") REFERENCES "queries"("query_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "query_messages" ADD CONSTRAINT "query_messages_sender_id_user_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "report_photos" ADD CONSTRAINT "report_photos_report_id_disease_reports_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "disease_reports"("report_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "sample_status_history" ADD CONSTRAINT "sample_status_history_sample_id_samples_sample_id_fkey" FOREIGN KEY ("sample_id") REFERENCES "samples"("sample_id");--> statement-breakpoint
ALTER TABLE "sample_status_history" ADD CONSTRAINT "sample_status_history_changed_by_user_id_fkey" FOREIGN KEY ("changed_by") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "samples" ADD CONSTRAINT "samples_report_id_disease_reports_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "disease_reports"("report_id");--> statement-breakpoint
ALTER TABLE "samples" ADD CONSTRAINT "samples_farmer_id_farmers_farmer_id_fkey" FOREIGN KEY ("farmer_id") REFERENCES "farmers"("farmer_id");--> statement-breakpoint
ALTER TABLE "samples" ADD CONSTRAINT "samples_crop_id_crops_crop_id_fkey" FOREIGN KEY ("crop_id") REFERENCES "crops"("crop_id");--> statement-breakpoint
ALTER TABLE "samples" ADD CONSTRAINT "samples_submitted_by_user_id_fkey" FOREIGN KEY ("submitted_by") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "samples" ADD CONSTRAINT "samples_origin_district_id_districts_district_id_fkey" FOREIGN KEY ("origin_district_id") REFERENCES "districts"("district_id");--> statement-breakpoint
ALTER TABLE "samples" ADD CONSTRAINT "samples_origin_muni_id_municipalities_municipality_id_fkey" FOREIGN KEY ("origin_muni_id") REFERENCES "municipalities"("municipality_id");--> statement-breakpoint
ALTER TABLE "samples" ADD CONSTRAINT "samples_received_by_user_id_fkey" FOREIGN KEY ("received_by") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "staff_profiles" ADD CONSTRAINT "staff_profiles_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "staff_profiles" ADD CONSTRAINT "staff_profiles_office_id_agri_offices_office_id_fkey" FOREIGN KEY ("office_id") REFERENCES "agri_offices"("office_id");--> statement-breakpoint
ALTER TABLE "staff_profiles" ADD CONSTRAINT "staff_profiles_district_id_districts_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("district_id");--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_granted_by_user_id_fkey" FOREIGN KEY ("granted_by") REFERENCES "user"("id") ON DELETE SET NULL;