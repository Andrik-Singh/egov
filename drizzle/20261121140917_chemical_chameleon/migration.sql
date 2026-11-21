ALTER TABLE "user_roles" DROP CONSTRAINT "user_roles_granted_by_user_id_fkey";--> statement-breakpoint
DROP INDEX "ix_user_roles_role";--> statement-breakpoint
ALTER TABLE "staff_profiles" DROP COLUMN "designation";--> statement-breakpoint
ALTER TABLE "user_roles" DROP COLUMN "granted_by";--> statement-breakpoint
ALTER TABLE "user_roles" DROP COLUMN "granted_at";--> statement-breakpoint
ALTER TABLE "user_roles" DROP CONSTRAINT "user_roles_pkey";--> statement-breakpoint
ALTER TABLE "user_roles" ADD PRIMARY KEY ("user_id");--> statement-breakpoint
ALTER TABLE "disease_reports" ALTER COLUMN "report_code" DROP NOT NULL;
