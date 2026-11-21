"use client";
import { EmptyState } from "@/components/shared/empty-state";
import { useTranslations } from "@/components/providers/translation-provider";

export default function MyHomePage() {
  const { t } = useTranslations();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold font-heading">
          {t("dashboard.title")}
        </h1>
        <p className="text-muted-foreground">{t("dashboard.welcome")}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="col-span-1 md:col-span-2">
          <EmptyState
            icon="file-text"
            title={t("dashboard.myReports")}
            description={t("dashboard.noReports")}
            action={{
              label: t("reports.new"),
              href: "/reports/new",
            }}
          />
        </div>
        <div>
          <EmptyState
            icon="help-circle"
            title={t("dashboard.myQueries")}
            description={t("dashboard.noQueries")}
            action={{
              label: t("queries.new"),
              href: "/queries/new",
            }}
          />
        </div>
      </div>
    </div>
  );
}
