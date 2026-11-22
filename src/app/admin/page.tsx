import { ChevronRight, FileText, Settings, Shield, Users } from "lucide-react";
import Link from "next/link";
import { getServerLocaleMessage } from "@/components/locale-initializer";
import { cn } from "@/lib/utils";
import { getSession, requireAuthAndRoles } from "@/lib/session";
import { listStaff } from "@/server/services/admin";
import { listReports } from "@/server/services/report";

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

export default async function AdminHomePage() {
  await requireAuthAndRoles("admin");
  const t = await getServerLocaleMessage();
  const session = await getSession();
  const requesterId = session?.user?.id ?? "";

  // Fetch total users count
  const userResult = await listStaff(requesterId, { pageSize: 1 });
  const totalUsers = userResult.total;

  // Fetch pending reports (submitted + under_review)
  const [reportsSubmitted, reportsUnderReview] = await Promise.all([
    listReports(requesterId, { status: "submitted", pageSize: 1 }),
    listReports(requesterId, { status: "under_review", pageSize: 1 }),
  ]);
  const pendingReports = reportsSubmitted.total + reportsUnderReview.total;

  const stats: { label: string; value: string | null; href: string }[] = [
    {
      label: t("admin.stats.totalUsers"),
      value: totalUsers.toString(),
      href: "/admin/users",
    },
    {
      label: t("admin.stats.pendingReports"),
      value: pendingReports.toString(),
      href: "/scientist/reports",
    },
    {
      label: t("admin.stats.activeSamples"),
      // There is no sample service yet, so there is no real number to show.
      // Replace null with the count once it exists.
      value: null,
      href: "/lab/samples",
    },
  ];

  const quickActions = [
    {
      icon: Users,
      label: t("admin.viewUsers"),
      description: t("admin.usersDesc"),
      href: "/admin/users",
    },
    {
      icon: Shield,
      label: t("admin.viewReference"),
      description: t("admin.referenceDesc"),
      href: "/admin/reference",
    },
    {
      icon: FileText,
      label: t("admin.viewAudit"),
      description: "View system audit logs",
      href: "/admin/audit",
    },
    {
      icon: Settings,
      label: t("admin.viewSettings"),
      description: "Configure system settings",
      href: "/admin/settings",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-semibold">
          {t("admin.title")}
        </h1>
        <p className="mt-1 text-muted-foreground">{t("admin.welcome")}</p>
      </div>

      {/* Stats: one panel, three cells split by hairlines */}
      <div className="grid divide-y overflow-hidden rounded-xl border md:grid-cols-3 md:divide-x md:divide-y-0">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className={cn(
              "group flex flex-col gap-2 p-5 transition-colors hover:bg-muted/50",
              focusRing,
            )}
          >
            <span className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
              {stat.label}
              <ChevronRight
                className="size-4 shrink-0 text-muted-foreground/60 transition-colors group-hover:text-foreground"
                strokeWidth={1.5}
              />
            </span>
            <span
              className={cn(
                "text-3xl font-semibold tabular-nums",
                stat.value === null && "text-muted-foreground",
              )}
            >
              {stat.value ?? "—"}
            </span>
          </Link>
        ))}
      </div>

      {/* Quick actions: a plain list, since these are destinations */}
      <section>
        <h2 className="mb-4 text-lg font-medium">{t("admin.quickActions")}</h2>
        <ul className="divide-y overflow-hidden rounded-xl border">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <li key={action.label}>
                <Link
                  href={action.href}
                  className={cn(
                    "group flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/50",
                    focusRing,
                  )}
                >
                  <Icon
                    className="size-4 shrink-0 text-muted-foreground"
                    strokeWidth={1.5}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">
                      {action.label}
                    </span>
                    <span className="block line-clamp-2 text-sm text-muted-foreground">
                      {action.description}
                    </span>
                  </span>
                  <ChevronRight
                    className="size-4 shrink-0 text-muted-foreground/60 transition-colors group-hover:text-foreground"
                    strokeWidth={1.5}
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
