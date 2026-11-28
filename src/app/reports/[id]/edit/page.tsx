import { getReport } from "@/server/services/report"
import { ReportDetail } from "@/server/validators/report-form-schema"
import { notFound } from "next/navigation"
import { ReportDetailView } from "@/components/shared/form/reportEditForm"
import { getDisease, getDiseaseByCrop } from "@/server/services/references"
import { getYourRoles } from "@/lib/auth/session"
import { listStaff } from "@/server/services/admin"

export default async function EditReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params
  const id = Number(rawId)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const [report,[role]] = await Promise.all([ getReport(id),getYourRoles()])
  if (!report || !report.cropId) notFound()
  const [disease, assigneId] = await Promise.all([getDiseaseByCrop(report.cropId), listStaff({
    role:'scientist'
  })])
  console.log(disease)
  console.log(assigneId)
  return (
    {/*<ReportDetailView

    ></ReportDetailView>*/}
  )
}
