"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Database, Settings, Shield, Plus } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "@/components/providers/translation-provider";

export default function AdminHomePage() {
  const { t } = useTranslations();

  const stats = [
    {
      icon: Users,
      label: t("admin.users"),
      value: "0",
      href: "/admin/users",
      color: "text-blue-600",
    },
    {
      icon: Database,
      label: t("admin.reference"),
      value: "0",
      href: "/admin/reference",
      color: "text-green-600",
    },
    {
      icon: Shield,
      label: t("admin.audit"),
      value: "0",
      href: "/admin/audit",
      color: "text-purple-600",
    },
    {
      icon: Settings,
      label: t("admin.settings"),
      value: "0",
      href: "/admin/settings",
      color: "text-orange-600",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold font-heading">{t("admin.title")}</h1>
        <p className="text-muted-foreground">{t("admin.welcome")}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.label}
              className="hover:shadow-lg transition-shadow"
            >
              <CardHeader className="pb-3">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <CardTitle className="text-lg">{stat.label}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-bold">{stat.value}</span>
                  <Button variant="ghost" size="sm">
                    <Link href={stat.href} className="flex items-center gap-1">
                      {t("common.view")}
                      <Plus className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
