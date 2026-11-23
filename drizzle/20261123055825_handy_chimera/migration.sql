ALTER TABLE "crop_disease_photos" ADD COLUMN "file_id" text;--> statement-breakpoint
ALTER TABLE "crop_photos" ADD COLUMN "file_id" text;--> statement-breakpoint
ALTER TABLE "crops" ADD COLUMN "scientific_name" varchar(80);--> statement-breakpoint
ALTER TABLE "crops" ADD COLUMN "category" varchar;--> statement-breakpoint
ALTER TABLE "crops" ADD COLUMN "season" varchar;--> statement-breakpoint
ALTER TABLE "crops" ADD COLUMN "content" jsonb;--> statement-breakpoint
ALTER TABLE "disease_photos" ADD COLUMN "file_id" text;--> statement-breakpoint
ALTER TABLE "diseases" ADD COLUMN "symptoms" text;--> statement-breakpoint
ALTER TABLE "diseases" ADD COLUMN "treatment" text;--> statement-breakpoint
ALTER TABLE "crop_disease_photos" ALTER COLUMN "file_size" SET DATA TYPE integer USING "file_size"::integer;--> statement-breakpoint
ALTER TABLE "crop_photos" ALTER COLUMN "file_size" SET DATA TYPE integer USING "file_size"::integer;--> statement-breakpoint
ALTER TABLE "disease_photos" ALTER COLUMN "file_size" SET DATA TYPE integer USING "file_size"::integer;--> statement-breakpoint
ALTER TABLE "diseases" ALTER COLUMN "description" SET DATA TYPE jsonb USING "description"::jsonb;