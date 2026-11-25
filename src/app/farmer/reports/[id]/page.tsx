import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ReportDetail } from "./_components/report-detail";
import { useReport } from "@/features/reports/hooks/use-reports";
import { useTranslations } from "@/components/providers/translation-provider";

interface ReportDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: ReportDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  return { title: "Report " + id };
}

async function ReportDetailContent({ params }: ReportDetailPageProps) {
  const { id } = await params;
  const { t } = useTranslations();
  const reportId = Number(id);

  const { report, isLoading, error } = useReport(reportId);

  if (isLoading) {
    return <div className="space-y-4 animate-pulse">Loading...</div>;
  }

  if (error || !report) {
    notFound();
  }

  return <ReportDetail report={report} />;
}

export default function ReportDetailPage({ params }: ReportDetailPageProps) {
  const { t } = useTranslations();

  return (
    <div className="container mx-auto py-6 px-4 max-w-4xl">
      <PageHeader
        title={t("reports.detail")}
        description={
          t("reports.detailDesc") ||
          "View detailed information about this disease report"
        }
      />
      <Suspense fallback={<div>Loading...</div>}>
        <ReportDetailContent params={params} />
      </Suspense>
    </div>
  );
}
