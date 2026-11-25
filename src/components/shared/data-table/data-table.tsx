"use client";
import { useState, type ReactNode } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type Column<T> = {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
};

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  getRowId: (row: T) => string;
  emptyLabel: string;
  selectable?: boolean;
  actions?: (row: T) => ReactNode;
}

const headClass =
  "h-10 text-xs font-medium uppercase tracking-wide text-muted-foreground first:rounded-l-xl last:rounded-r-xl";

export function DataTable<T>({
  data,
  columns,
  getRowId,
  emptyLabel,
  selectable = false,
  actions,
}: DataTableProps<T>) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const allSelected = data.length > 0 && selected.size === data.length;
  const someSelected = selected.size > 0 && !allSelected;
  const colSpan = columns.length + (selectable ? 1 : 0) + (actions ? 1 : 0);

  function toggleAll(checked: boolean) {
    setSelected(checked ? new Set(data.map(getRowId)) : new Set());
  }

  function toggleOne(id: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  return (
    <Table>
      <TableHeader className="bg-muted/60 [&_tr]:border-0">
        <TableRow className="border-0 hover:bg-transparent">
          {selectable && (
            <TableHead className={`${headClass} w-10 pl-4`}>
              <Checkbox
                aria-label="Select all"
                checked={
                  allSelected ? true : someSelected ? "indeterminate" : false
                }
                onCheckedChange={(v) => toggleAll(v === true)}
              />
            </TableHead>
          )}
          {columns.map((c) => (
            <TableHead
              key={c.header}
              className={`${headClass} ${c.className ?? ""}`}
            >
              {c.header}
            </TableHead>
          ))}
          {actions && <TableHead className={headClass} />}
        </TableRow>
      </TableHeader>

      <TableBody>
        {data.map((row) => {
          const id = getRowId(row);
          const isSelected = selected.has(id);
          return (
            <TableRow
              key={id}
              data-state={isSelected ? "selected" : undefined}
              className="h-16"
            >
              {selectable && (
                <TableCell className="pl-4">
                  <Checkbox
                    aria-label="Select row"
                    checked={isSelected}
                    onCheckedChange={(v) => toggleOne(id, v === true)}
                  />
                </TableCell>
              )}
              {columns.map((c) => (
                <TableCell key={c.header} className={c.className}>
                  {c.cell(row)}
                </TableCell>
              ))}
              {actions && (
                <TableCell className="pr-4 text-right">
                  {actions(row)}
                </TableCell>
              )}
            </TableRow>
          );
        })}

        {data.length === 0 && (
          <TableRow className="hover:bg-transparent">
            <TableCell
              colSpan={colSpan}
              className="py-10 text-center text-muted-foreground"
            >
              {emptyLabel}
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
