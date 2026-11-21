import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, Edit, UserX } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listStaffAction } from "@/server/actions/admin";
import { getLocaleData, getServerLocaleMessage } from "@/components/locale-initializer";

export default async function AdminUsersPage() {
  const t=await getServerLocaleMessage()
  // Get initial data server-side
  const result = await listStaffAction(new FormData());
  const staff = result?.data || [];
  const total = result?.total || 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin.users")}
        description={t("admin.usersDesc")}
        action={
          <Link href="/admin/users/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              {t("admin.createUser")}
            </Button>
          </Link>
        }
      />

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("common.name")}</TableHead>
              <TableHead>{t("common.email")}</TableHead>
              <TableHead>{t("common.roles")}</TableHead>
              <TableHead>{t("admin.district")}</TableHead>
              <TableHead>{t("admin.office")}</TableHead>
              <TableHead>{t("admin.status")}</TableHead>
              <TableHead className="text-right">
                {t("common.actions")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {staff.map((user) => (
              <TableRow key={user.userId}>
                <TableCell className="font-medium">
                  {user.name || "—"}
                </TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {user.roles.map((role: string) => (
                      <Badge key={role} variant="secondary" className="text-xs">
                        {role}
                      </Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell>
                  {user.districtNameNe || user.districtNameEn || "—"}
                </TableCell>
                <TableCell>{user.officeName || "—"}</TableCell>
                <TableCell>
                  <Badge
                    variant={user.phoneNumberVerified ? "default" : "secondary"}
                    className="capitalize"
                  >
                    {user.phoneNumberVerified ? "active" : "inactive"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Link href={`/admin/users/${user.userId}/edit`}>
                      <Button variant="ghost" size="icon">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive"
                    >
                      <UserX className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {staff.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center py-8 text-muted-foreground"
                >
                  {t("admin.noUsers")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {total > 20 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled>
            {t("common.previous")}
          </Button>
          <span className="text-sm text-muted-foreground">Page 1</span>
          <Button variant="outline" size="sm">
            {t("common.next")}
          </Button>
        </div>
      )}
    </div>
  );
}
