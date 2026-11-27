ALTER TABLE "report_photos" RENAME COLUMN "photo_id" TO "file_id";--> statement-breakpoint
ALTER TABLE "report_photos" RENAME COLUMN "storage_key" TO "url";--> statement-breakpoint
ALTER TABLE "disease_reports" DROP CONSTRAINT "chk_reports_lng";--> statement-breakpoint
ALTER TABLE "disease_reports" RENAME CONSTRAINT "chk_reports_lat" TO "lat_lng_together";--> statement-breakpoint
ALTER INDEX "ix_reports_status" RENAME TO "disease_reports_status_idx";--> statement-breakpoint
DROP INDEX "ix_reports_farmer";--> statement-breakpoint
ALTER TABLE "disease_reports" ALTER COLUMN "observed_on" SET DATA TYPE date USING "observed_on"::date;--> statement-breakpoint
ALTER TABLE "report_photos" ALTER COLUMN "url" SET DATA TYPE text USING "url"::text;--> statement-breakpoint
ALTER TABLE "report_photos" ALTER COLUMN "caption" SET DATA TYPE text USING "caption"::text;--> statement-breakpoint
DROP INDEX "disease_reports_status_idx";--> statement-breakpoint
CREATE INDEX "disease_reports_status_idx" ON "disease_reports" ("status");--> statement-breakpoint
CREATE INDEX "disease_reports_district_idx" ON "disease_reports" ("district_id");--> statement-breakpoint
CREATE INDEX "disease_reports_crop_idx" ON "disease_reports" ("crop_id");--> statement-breakpoint
CREATE INDEX "disease_reports_observed_on_idx" ON "disease_reports" ("observed_on");--> statement-breakpoint
CREATE INDEX "disease_reports_created_by_idx" ON "disease_reports" ("entered_by");--> statement-breakpoint
CREATE INDEX "disease_reports_assigned_to_idx" ON "disease_reports" ("assigned_to");--> statement-breakpoint
ALTER TABLE "disease_reports" DROP CONSTRAINT "disease_reports_entered_by_user_id_fkey", ADD CONSTRAINT "disease_reports_entered_by_user_id_fkey" FOREIGN KEY ("entered_by") REFERENCES "user"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "disease_reports" DROP CONSTRAINT "disease_reports_crop_id_crops_crop_id_fkey", ADD CONSTRAINT "disease_reports_crop_id_crops_crop_id_fkey" FOREIGN KEY ("crop_id") REFERENCES "crops"("crop_id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "disease_reports" DROP CONSTRAINT "disease_reports_suspected_disease_id_diseases_disease_id_fkey", ADD CONSTRAINT "disease_reports_suspected_disease_id_diseases_disease_id_fkey" FOREIGN KEY ("suspected_disease_id") REFERENCES "diseases"("disease_id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "disease_reports" DROP CONSTRAINT "disease_reports_district_id_districts_district_id_fkey", ADD CONSTRAINT "disease_reports_district_id_districts_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("district_id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "disease_reports" DROP CONSTRAINT "disease_reports_mU3O50P0GDP9_fkey", ADD CONSTRAINT "disease_reports_mU3O50P0GDP9_fkey" FOREIGN KEY ("municipality_id") REFERENCES "municipalities"("municipality_id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "disease_reports" DROP CONSTRAINT "disease_reports_assigned_to_user_id_fkey", ADD CONSTRAINT "disease_reports_assigned_to_user_id_fkey" FOREIGN KEY ("assigned_to") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "disease_reports" ADD CONSTRAINT "ward_no_range" CHECK ("ward_no" IS NULL OR "ward_no" BETWEEN 1 AND 100);--> statement-breakpoint
ALTER TABLE "disease_reports" DROP CONSTRAINT "lat_lng_together", ADD CONSTRAINT "lat_lng_together" CHECK (("latitude" IS NULL) = ("longitude" IS NULL));