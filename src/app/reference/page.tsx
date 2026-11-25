"use client";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Bug, Building2, ChevronRight, Landmark, MapPin, Plus, Wheat } from "lucide-react";
import { useTranslations } from "@/components/providers/translation-provider";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";

type ResourceKey = "districts" | "municipalities" | "offices" | "crops" | "diseases";

type Resource = {
  key: ResourceKey;
  icon: LucideIcon;
};

const groups: { titleKey: string; descKey: string; items: Resource[] }[] = [
  {
    titleKey: "admin.geography",
    descKey: "admin.geographyDesc",
    items: [
      { key: "districts", icon: MapPin },
      { key: "municipalities", icon: Building2 },
      { key: "offices", icon: Landmark },
    ],
  },
  {
    titleKey: "admin.agriculture",
    descKey: "admin.agricultureDesc",
    items: [
      { key: "crops", icon: Wheat },
      { key: "diseases", icon: Bug },
    ],
  },
];

// Register numbers run across groups: 01–03, then 04–05
const offsets = groups.map((_, i) =>
  groups.slice(0, i).reduce((sum, g) => sum + g.items.length, 0),
);

const counts: Partial<Record<ResourceKey, number>> = {};

export default function ReferencePage() {
  const { t } = useTranslations();

  return (
    <div className="space-y-12">
      <PageHeader
        title={t("admin.reference")}
        description={t("admin.referenceDesc")}
      />

      {groups.map((group, groupIndex) => (
        <section
          key={group.titleKey}
          className="grid gap-4 lg:grid-cols-[240px_1fr] lg:gap-10"
        >
          <div>
            <h2 className="text-base font-medium">{t(group.titleKey)}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t(group.descKey)}
            </p>
          </div>

          <ul className="divide-y overflow-hidden rounded-lg border bg-card">
            {group.items.map(({ key, icon: Icon }, i) => {
              const count = counts[key];
              const number = String(offsets[groupIndex] + i + 1).padStart(2, "0");
              return (
                <li
                  key={key}
                  className="group relative flex items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/50 focus-within:ring-2 focus-within:ring-inset focus-within:ring-ring"
                >
                  <span className="w-6 font-mono text-xs tabular-nums text-muted-foreground">
                    {number}
                  </span>
                  <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />

                  <div className="min-w-0 flex-1">
                    <h3 className="font-medium">
                      <Link
                        href={`/reference/${key}`}
                        className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
                      >
                        {t(`admin.${key}`)}
                      </Link>
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t(`admin.${key}Desc`)}
                    </p>
                  </div>

                  {count !== undefined && (
                    <p className="text-right font-mono text-sm tabular-nums">
                      {count}
                      <span className="ml-1.5 text-xs text-muted-foreground">
                        {t("admin.records")}
                      </span>
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
