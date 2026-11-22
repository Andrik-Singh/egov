import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { DataTablePagination } from "@/components/shared/data-table/pagination";
import { listStaffAction } from "@/server/actions/admin";
import { getServerLocaleMessage } from "@/components/locale-initializer";
import { UsersToolbar } from "./_components/users-toolbar";
import { UsersTable } from "./_components/users-table";
import type { Option, StaffRow } from "./_components/types";

const PAGE_SIZE = 20;

type RawSearchParams = Record<string, string | string[] | undefined>;

const pick = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const t = await getServerLocaleMessage();
  const sp = await searchParams;

  const params = {
    search: pick(sp.search),
    role: pick(sp.role),
    districtId: pick(sp.districtId),
    banned: pick(sp.banned),
  };
  const page = Math.max(1, Number(pick(sp.page)) || 1);
  const formData = new FormData();
  for (const [key, value] of Object.entries(params)) {
    if (value) formData.set(key, value);
  }
  formData.set("page", String(page));
  formData.set("pageSize", String(PAGE_SIZE));

  const result = await listStaffAction(formData);
  const staff = (result?.data || []) as StaffRow[];
  const total = result?.total || 0;
  const districts: Option[] = [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin.users")}
        description={t("admin.usersDesc")}
        action={
          <Button className="rounded-full" asChild>
            <Link href="/admin/users/new">
              {t("admin.createUser")}
              <Plus className="ml-2 size-4" />
            </Link>
          </Button>
        }
      />

      <div className="space-y-4 rounded-2xl border bg-card p-4">
        <UsersToolbar total={total} districts={districts} />

        <UsersTable
          staff={staff}
          labels={{
            name: t("common.name"),
            email: t("common.email"),
            roles: t("common.roles"),
            district: t("admin.district"),
            office: t("admin.office"),
            status: t("admin.status"),
            empty: t("admin.noUsers"),
          }}
        />

        <DataTablePagination
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          params={params}
          previousLabel={t("common.previous")}
          nextLabel={t("common.next")}
        />
      </div>
    </div>
  );
}
