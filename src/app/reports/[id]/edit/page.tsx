import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getReport, updateReport } from "@/server/services/report";
import { UpdateReportInput } from "@/server/validators/report-form-schema";
import { notFound } from "next/navigation";
import { ReportDetailView } from "@/components/shared/form/reportEditForm";
import { getDiseaseByCrop } from "@/server/services/references";
import { getYourRoles } from "@/lib/auth/session";
import { listStaff } from "@/server/services/admin";
import { revalidatePath } from "next/cache";

export type SaveResult =
  | { success: true; data?: unknown }
  | { success: false; error: string };

type EditField =
  | "status"
  | "severity"
  | "assignedTo"
  | "suspectedDiseaseId"
  | "resolutionNote";

type ReportEditAbility = Record<EditField, boolean>;

const canEdit = (role: string): ReportEditAbility => {
  if (role === "office") {
    return {
      status: true,
      severity: false,
      assignedTo: true,
      suspectedDiseaseId: false,
      resolutionNote: false,
    };
  }
  if (role === "admin" || role === "scientist") {
    return {
      status: true,
      severity: true,
      assignedTo: true,
      suspectedDiseaseId: true,
      resolutionNote: true,
    };
  }
  return {
    status: false,
    severity: false,
    assignedTo: false,
    suspectedDiseaseId: false,
    resolutionNote: false,
  };
};

export default async function EditReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [report, [role]] = await Promise.all([getReport(id), getYourRoles()]);
  if (!report || !report.cropId) notFound();

  const [diseases, staff] = await Promise.all([
    getDiseaseByCrop(report.cropId),
    listStaff({ role: "scientist" }),
  ]);

  const assignees = staff.data.map((person) => ({
    id: person.userId,
    name: person.name ?? "Unnamed user",
  }));

  const diseaseOptions = diseases.map((d) => ({
    id: d.diseaseId,
    label: `${d.diseaseNameEn} (${d.diseaseNameNe})`,
  }));

  async function saveReport(args: {
    reportId: number;
    rawData: Partial<UpdateReportInput>;
  }): Promise<SaveResult> {
    "use server";
    try {
      const result = await updateReport(args);
      revalidatePath("/reports", "layout");
      return result;
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Could not save changes",
      };
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <Link
        href={`/reports/${id}`}
        className="inline-flex h-9 items-center gap-2 rounded-lg bg-muted px-3 text-sm font-medium transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All reports
      </Link>

      <div className="mt-8">
        <ReportDetailView
          assignees={assignees}
          diseases={diseaseOptions}
          ability={canEdit(role)}
          report={report}
          saveReport={saveReport}
        />
      </div>
    </div>
  );
}
