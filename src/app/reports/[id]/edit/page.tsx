import { getReport } from "@/server/services/report"
import { ReportDetail } from "@/server/validators/report-form-schema"
import { notFound } from "next/navigation"

export default async function EditReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params
  const id = Number(rawId)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const report: ReportDetail | null = await getReport(id)
  if (!report) notFound()
}
