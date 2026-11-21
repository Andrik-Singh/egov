import { EmptyState } from "@/components/shared/empty-state";
import { useTranslations } from "@/components/providers/translation-provider";

export default function LabHomePage() {
  const { t } = useTranslations();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold font-heading">
          {t("dashboard.title")}
        </h1>
        <p className="text-muted-foreground">{t("dashboard.welcomeLab")}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="col-span-1 md:col-span-2">
          <EmptyState
            icon="flask-conical"
            title={t("dashboard.incomingSamples")}
            description={t("dashboard.noIncomingSamples")}
          />
        </div>
        <div>
          <EmptyState
            icon="shield"
            title={t("dashboard.overdueSamples")}
            description={t("dashboard.noOverdueSamples")}
          />
        </div>
      </div>
    </div>
  );
}
