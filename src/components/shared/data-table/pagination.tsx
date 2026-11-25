import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DataTablePaginationProps {
  page: number;
  pageSize: number;
  total: number;
  params: Record<string, string | undefined>;
  previousLabel: string;
  nextLabel: string;
}

export function DataTablePagination({
  page,
  pageSize,
  total,
  params,
  previousLabel,
  nextLabel,
}: DataTablePaginationProps) {
  if (total === 0) return null;

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  function href(target: number) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
    if (target > 1) qs.set("page", String(target));
    const s = qs.toString();
    return s ? `?${s}` : "?";
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1">
      <p className="text-sm text-muted-foreground">
        Showing {from}–{to} of {total}
      </p>

      {totalPages > 1 && (
        <div className="flex items-center gap-2">
          {page > 1 ? (
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              asChild
            >
              <Link href={href(page - 1)}>
                <ChevronLeft className="size-4" />
                {previousLabel}
              </Link>
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              disabled
            >
              <ChevronLeft className="size-4" />
              {previousLabel}
            </Button>
          )}

          <span className="text-sm text-muted-foreground">
            {page} / {totalPages}
          </span>

          {page < totalPages ? (
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              asChild
            >
              <Link href={href(page + 1)}>
                {nextLabel}
                <ChevronRight className="size-4" />
              </Link>
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              disabled
            >
              {nextLabel}
              <ChevronRight className="size-4" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
