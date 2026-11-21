"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { useTranslations } from "@/components/providers/translation-provider";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function OfficeHomePage() {
  const { t } = useTranslations();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold font-heading">
          {t("dashboard.title")}
        </h1>
        <p className="text-muted-foreground">{t("dashboard.welcomeOffice")}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="col-span-1 md:col-span-2">
          <EmptyState
            icon="users"
            title={t("dashboard.districtFarmers")}
            description={t("dashboard.noFarmers")}
            action={{
              label: t("farmers.new"),
              href: "/office/farmers/new",
            }}
          />
        </div>
        <div>
          <EmptyState
            icon="file-text"
            title={t("dashboard.districtReports")}
            description={t("dashboard.noReports")}
            action={{
              label: t("reports.new"),
              href: "/reports/new",
            }}
          />
        </div>
        <div>
          <EmptyState
            icon="flask-conical"
            title={t("dashboard.samples")}
            description={t("dashboard.noSamples")}
          />
        </div>
      </div>
    </div>
  );
}
