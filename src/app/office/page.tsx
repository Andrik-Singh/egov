
import Link from "next/link";
import {
  Users,
  UserPlus,
  UserCog,
  FileText,
  ArrowUpRight,
} from "lucide-react";

import { getServerLocaleMessage } from "@/components/locale-initializer";
import { Button } from "@/components/ui/button";

export default async function OfficeHomePage() {
  const t = await getServerLocaleMessage();

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-6 py-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold font-heading">
          {t("dashboard.title")}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {t("dashboard.welcomeOffice")}
        </p>
      </div>

      {/* Management cards */}
      <div className="grid gap-5 md:grid-cols-2">

        {/* Staff management */}
        <section className="rounded-xl border bg-card p-6">
          <div className="flex items-start gap-4">
            <div className="rounded-lg bg-primary/10 p-3">
              <UserCog className="size-6 text-primary" />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                {t("dashboard.staffManagement")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("dashboard.staffManagementDescription")}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/office/staff/new">
                <UserPlus className="mr-2 size-4" />
                {t("dashboard.createStaff")}
              </Link>
            </Button>

            <Button variant="outline" asChild>
              <Link href="/office/staff">
                {t("dashboard.manageStaff")}
                <ArrowUpRight className="ml-2 size-4" />
              </Link>
            </Button>
          </div>
        </section>

        {/* User management */}
        <section className="rounded-xl border bg-card p-6">
          <div className="flex items-start gap-4">
            <div className="rounded-lg bg-primary/10 p-3">
              <Users className="size-6 text-primary" />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                {t("dashboard.userManagement")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("dashboard.userManagementDescription")}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/office/users/new">
                <UserPlus className="mr-2 size-4" />
                {t("dashboard.createUser")}
              </Link>
            </Button>

            <Button variant="outline" asChild>
              <Link href="/office/users">
                {t("dashboard.manageUsers")}
                <ArrowUpRight className="ml-2 size-4" />
              </Link>
            </Button>
          </div>
        </section>

        {/* District reports - full width */}
        <section className="col-span-full rounded-xl border bg-card p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="rounded-lg bg-primary/10 p-3">
                <FileText className="size-6 text-primary" />
              </div>

              <div>
                <h2 className="text-lg font-semibold">
                  {t("dashboard.districtReports")}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("dashboard.districtReportsDescription")}
                </p>
              </div>
            </div>

            <Button asChild>
              <Link href="/office/reports">
                {t("dashboard.manageReports")}
                <ArrowUpRight className="ml-2 size-4" />
              </Link>
            </Button>
          </div>

          <div className="mt-6 rounded-lg border border-dashed p-10 text-center">
            <FileText className="mx-auto size-8 text-muted-foreground" />

            <p className="mt-3 font-medium">
              {t("dashboard.noReports")}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
