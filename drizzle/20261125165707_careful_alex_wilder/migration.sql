ALTER TABLE "disease_reports" DROP CONSTRAINT "disease_reports_farmer_id_farmers_farmer_id_fkey";--> statement-breakpoint
ALTER TABLE "user_roles" ALTER COLUMN "role" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "app_role";--> statement-breakpoint
CREATE TYPE "app_role" AS ENUM('farmer', 'office', 'lab', 'scientist', 'admin');--> statement-breakpoint
ALTER TABLE "user_roles" ALTER COLUMN "role" SET DATA TYPE "app_role" USING "role"::"app_role";--> statement-breakpoint
ALTER TABLE "disease_reports" DROP COLUMN "farmer_id";--> statement-breakpoint
ALTER TABLE "report_photos" DROP COLUMN "mime_type";--> statement-breakpoint
ALTER TABLE "report_photos" DROP COLUMN "file_size_kb";--> statement-breakpoint
-- Drop identity FIRST
ALTER TABLE "report_photos" ALTER COLUMN "photo_id" DROP IDENTITY IF EXISTS;

-- Then change the type
ALTER TABLE "report_photos" ALTER COLUMN "photo_id" SET DATA TYPE text USING "photo_id"::text;
CREATE INDEX "ix_reports_farmer" ON "disease_reports" ("entered_by");
