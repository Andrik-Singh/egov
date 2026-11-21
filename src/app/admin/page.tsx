import {
  ChevronRight,
  FileText,
  FlaskConical,
  Settings,
  Shield,
  Users,
} from "lucide-react";
import Link from "next/link";
import { getServerLocaleMessage } from "@/components/locale-initializer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSession, requireAuthAndRoles } from "@/lib/session";
import { listStaff } from "@/server/services/admin";
import { listReports } from "@/server/services/report";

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

  // Samples - placeholder until sample service exists
  const activeSamples = 0;

  const stats = [
    {
      icon: Users,
      label: t("admin.stats.totalUsers"),
      value: totalUsers.toString(),
      href: "/admin/users",
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      icon: FileText,
      label: t("admin.stats.pendingReports"),
      value: pendingReports.toString(),
      href: "/scientist/reports",
      color: "text-orange-600",
      bgColor: "bg-orange-100 dark:bg-orange-900/30",
    },
    {
      icon: FlaskConical,
      label: t("admin.stats.activeSamples"),
      value: activeSamples.toString(),
      href: "/lab/samples",
      color: "text-green-600",
      bgColor: "bg-green-100 dark:bg-green-900/30",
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
        <h1 className="text-2xl font-bold font-heading">{t("admin.title")}</h1>
        <p className="text-muted-foreground">{t("admin.welcome")}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className={`mb-3 flex h-12 w-12 items-center justify-center rounded-lg ${stat.bgColor}`}>
                  <Icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <CardTitle className="text-lg text-muted-foreground font-normal">{stat.label}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <Link href={stat.href} className="block">
                  <div className="flex items-baseline justify-between group">
                    <span className="text-3xl font-bold tabular-nums">{stat.value}</span>
                    <ChevronRight className="h-5 w-5 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors" />
                  </div>
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">{t("admin.quickActions")}</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link key={action.label} href={action.href} className="block">
                <Card className="hover:shadow-md hover:border-primary/50 transition-all h-full">
                  <CardContent className="pt-6 pb-6">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-muted">
                      <Icon className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <h3 className="mb-1 font-medium">{action.label}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">{action.description}</p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
