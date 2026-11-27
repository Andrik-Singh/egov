"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "@/components/providers/translation-provider";

interface ReportsPaginationProps {
  page: number;
  totalPages: number;
  total: number;
  params: Record<string, string>;
}

export function ReportsPagination({
  page,
  totalPages,
  total,
  params,
}: ReportsPaginationProps) {
  const { t } = useTranslations();
  if (totalPages <= 1) return null;

  const hrefFor = (p: number) => {
    const qs = new URLSearchParams(params);
    qs.set("page", String(p));
    return `/my/reports?${qs.toString()}`;
  };

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between gap-4"
    >
      <p className="text-sm text-muted-foreground">
        {page} / {totalPages} · {total}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" asChild disabled={page <= 1}>
          <Link
            href={hrefFor(page - 1)}
            aria-disabled={page <= 1}
            className={page <= 1 ? "pointer-events-none opacity-50" : ""}
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            {t("common.previous")}
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link
            href={hrefFor(page + 1)}
            aria-disabled={page >= totalPages}
            className={
              page >= totalPages ? "pointer-events-none opacity-50" : ""
            }
          >
            {t("common.next")}
            <ChevronRight className="ml-1 h-4 w-4" />
          </Link>
        </Button>
      </div>
    </nav>
  );
}
