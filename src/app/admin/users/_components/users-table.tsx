"use client";

import { Badge } from "@/components/ui/badge";
import {
  DataTable,
  type Column,
} from "@/components/shared/data-table/data-table";
import { UserRowActions } from "./user-row-actions";
import type { StaffRow, TableLabels } from "./types";

export function UsersTable({
  staff,
  labels,
}: {
  staff: StaffRow[];
  labels: TableLabels;
}) {
  const columns: Column<StaffRow>[] = [
    {
      header: labels.name,
      cell: (u) => (
        <div className="flex items-center gap-3">
          <span className="font-medium">{u.name || "—"}</span>
        </div>
      ),
    },
    {
      header: labels.email,
      cell: (u) => u.email,
      className: "text-muted-foreground",
    },
    {
      header: labels.roles,
      cell: (u) => (
        <div className="flex flex-wrap gap-1">
          {u.roles.map((r) => (
            <Badge key={r} variant="secondary" className="text-xs capitalize">
              {r}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      header: labels.district,
      cell: (u) => u.districtNameNe || u.districtNameEn || "—",
    },
    { header: labels.office, cell: (u) => u.officeName || "—" },
    {
      header: labels.status,
      cell: (u) => {
        const active = !!u.phoneNumberVerified;
        return (
          <Badge variant="outline" className="gap-1.5 rounded-full capitalize">
            <span
              className={`size-1.5 rounded-full ${
                active ? "bg-green-500" : "bg-muted-foreground"
              }`}
            />
            {active ? "active" : "inactive"}
          </Badge>
        );
      },
    },
  ];

  return (
    <DataTable
      data={staff}
      columns={columns}
      getRowId={(u) => u.userId}
      emptyLabel={labels.empty}
      actions={(u) => <UserRowActions user={u} />}
    />
  );
}
