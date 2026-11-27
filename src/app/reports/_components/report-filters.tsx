"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslations } from "@/components/providers/translation-provider";
import { useQueryParams } from "@/hooks/use-search-params";

const ALL = "all";
const FILTER_KEYS = ["cropId", "districtId", "status", "from", "to"] as const;
const STATUSES = [
  "submitted",
  "under_review",
  "sample_requested",
  "resolved",
  "closed",
] as const;

interface Option {
  value: string | number;
  label: string;
}

interface ReportFiltersProps {
  cropOptions: Option[];
  districtOptions: Option[] | null;
}

export function ReportFilters({
  cropOptions,
  districtOptions,
}: ReportFiltersProps) {
  const { t } = useTranslations();
  const { searchParams, setParams } = useQueryParams();

  const get = (key: (typeof FILTER_KEYS)[number]) => searchParams.get(key) ?? "";
  const hasActiveFilters = FILTER_KEYS.some((k) => get(k));

  const handleSelect = (key: (typeof FILTER_KEYS)[number], value: string) =>
    setParams({ [key]: value === ALL ? null : value });

  const handleClear = () =>
    setParams(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])));

  return (
    <div className="flex flex-wrap gap-4 rounded-lg border bg-card p-4">
      <div className="min-w-[200px] flex-1">
        <Label className="mb-1 block text-sm font-medium">
          {t("reports.crop")}
        </Label>
        <Select
          value={get("cropId") || ALL}
          onValueChange={(v) => handleSelect("cropId", v)}
        >
          <SelectTrigger>
            <SelectValue placeholder={t("common.all")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("common.all")}</SelectItem>
            {cropOptions.map((crop) => (
              <SelectItem key={crop.value} value={crop.value.toString()}>
                {crop.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[200px] flex-1">
        {districtOptions &&
          <>
            <Label className="mb-1 block text-sm font-medium">
              {t("reports.district")}
            </Label>
            <Select
              value={get("districtId") || ALL}
              onValueChange={(v) => handleSelect("districtId", v)}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("common.all")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t("common.all")}</SelectItem>
                {districtOptions.map((district) => (
                  <SelectItem
                    key={district.value}
                    value={district.value.toString()}
                  >
                    {district.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      </div>

      <div className="min-w-[180px] flex-1">
        <Label className="mb-1 block text-sm font-medium">
          {t("reports.status")}
        </Label>
        <Select
          value={get("status") || ALL}
          onValueChange={(v) => handleSelect("status", v)}
        >
          <SelectTrigger>
            <SelectValue placeholder={t("common.all")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("common.all")}</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {t(`reports.status.${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[180px] flex-1">
        <Label className="mb-1 block text-sm font-medium">
          {t("reports.fromDate")}
        </Label>
        <Input
          type="date"
          value={get("from")}
          max={get("to") || undefined}
          onChange={(e) => setParams({ from: e.target.value })}
        />
      </div>

      <div className="min-w-[180px] flex-1">
        <Label className="mb-1 block text-sm font-medium">
          {t("reports.toDate")}
        </Label>
        <Input
          type="date"
          value={get("to")}
          min={get("from") || undefined}
          max={new Date().toISOString().split("T")[0]}
          onChange={(e) => setParams({ to: e.target.value })}
        />
      </div>

      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleClear}
          className="self-end"
        >
          <X className="mr-1 h-4 w-4" />
          {t("reports.clearFilters")}
        </Button>
      )}
    </div>
  );
}
