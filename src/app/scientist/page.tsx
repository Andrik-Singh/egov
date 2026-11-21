"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { useTranslations } from "@/components/providers/translation-provider";

export default function ScientistHomePage() {
  const { t } = useTranslations();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold font-heading">
          {t("dashboard.title")}
        </h1>
        <p className="text-muted-foreground">
          {t("dashboard.welcomeScientist")}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="col-span-1 md:col-span-2">
          <EmptyState
            icon="file-text"
            title={t("dashboard.reportsToReview")}
            description={t("dashboard.noReportsToReview")}
          />
        </div>
        <div>
          <EmptyState
            icon="flask-conical"
            title={t("dashboard.resultsAwaitingRelease")}
            description={t("dashboard.noResultsAwaitingRelease")}
          />
        </div>
      </div>
    </div>
  );
}
