
import {
  ChevronRight,
  FileText,
  Shield,
  Users,
  UserCog,
  Wheat,
} from "lucide-react";
import Link from "next/link";

import { getServerLocaleMessage } from "@/components/locale-initializer";
import { cn } from "@/lib/utils";

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

export default async function AdminHomePage() {
  const t = await getServerLocaleMessage();

  const managementCards = [
    {
      icon: Users,
      label: t("admin.farmerManagement"),
      description: t("admin.farmerManagementDesc"),
      href: "/admin/farmers",
      actions: [
        {
          label: t("admin.createFarmer"),
          href: "/admin/farmers/new",
        },
        {
          label: t("admin.manageFarmers"),
          href: "/admin/farmers",
        },
      ],
    },
    {
      icon: UserCog,
      label: t("admin.staffManagement"),
      description: t("admin.staffManagementDesc"),
      href: "/admin/staff",
      actions: [
        {
          label: t("admin.createStaff"),
          href: "/admin/staff/new",
        },
        {
          label: t("admin.manageStaff"),
          href: "/admin/staff",
        },
      ],
    },
  ];

  const quickActions = [
    {
      icon: Shield,
      label: t("admin.viewReference"),
      description: t("admin.referenceDesc"),
      href: "/reference",
    },
    {
      icon: Wheat,
      label: t("admin.viewCrops"),
      description: t("admin.cropsDesc"),
      href: "/admin/crops",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-6 py-8">
      {/* Page heading */}
      <div>
        <h1 className="font-heading text-2xl font-semibold">
          {t("admin.title")}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {t("admin.welcome")}
        </p>
      </div>

      {/* Farmer and staff management */}
      <div className="grid gap-5 md:grid-cols-2">
        {managementCards.map((card) => {
          const Icon = card.icon;

          return (
            <section
              key={card.label}
              className="rounded-xl border bg-card p-6"
            >
              <div className="flex items-start gap-4">
                <div className="rounded-lg bg-primary/10 p-3">
                  <Icon className="size-6 text-primary" />
                </div>

                <div>
                  <h2 className="text-lg font-semibold">
                    {card.label}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {card.description}
                  </p>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                {card.actions.map((action, index) => (
                  <Link
                    key={action.label}
                    href={action.href}
                    className={cn(
                      "inline-flex h-9 items-center justify-center rounded-md px-4 text-sm font-medium transition-colors",
                      focusRing,
                      index === 0
                        ? "bg-primary text-primary-foreground hover:bg-primary/90"
                        : "border bg-background hover:bg-muted",
                    )}
                  >
                    {action.label}
                    {index !== 0 && (
                      <ChevronRight className="ml-2 size-4" />
                    )}
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* District reports */}
      <section className="rounded-xl border bg-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="rounded-lg bg-primary/10 p-3">
              <FileText className="size-6 text-primary" />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                {t("admin.districtReports")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("admin.districtReportsDesc")}
              </p>
            </div>
          </div>

          <Link
            href="/admin/reports"
            className={cn(
              "inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90",
              focusRing,
            )}
          >
            {t("admin.manageReports")}
            <ChevronRight className="ml-2 size-4" />
          </Link>
        </div>
      </section>

      {/* Reference management */}
      <section>
        <h2 className="mb-4 text-lg font-semibold">
          {t("admin.quickActions")}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <Link
                key={action.label}
                href={action.href}
                className={cn(
                  "group flex items-center gap-4 rounded-xl border bg-card p-5 transition-colors hover:bg-muted/50",
                  focusRing,
                )}
              >
                <Icon className="size-5 shrink-0 text-muted-foreground" />

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">
                    {action.label}
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {action.description}
                  </span>
                </span>

                <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
