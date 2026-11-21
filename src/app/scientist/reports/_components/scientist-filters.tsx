"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Calendar, X } from "lucide-react";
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
import { useCrops } from "@/hooks/use-crops";
import { useDistricts } from "@/hooks/use-districts";
import { useTranslations } from "@/components/providers/translation-provider";

interface ScientistFiltersProps {
  onFiltersChange: (filters: any) => void;
}

export function ScientistFilters({ onFiltersChange }: ScientistFiltersProps) {
  const { t } = useTranslations();
  const router = useRouter();
  const searchParams = useSearchParams();

  const { options: cropOptions } = useCrops();
  const { options: districtOptions } = useDistricts();

  const [filters, setFilters] = useState({
    cropId: searchParams.get("cropId") || "",
    districtId: searchParams.get("districtId") || "",
    status: searchParams.get("status") || "",
    from: searchParams.get("from") || "",
    to: searchParams.get("to") || "",
  });

  const handleChange = (key: string, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);

    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    params.set("page", "1");
    router.push(`/scientist/reports?${params.toString()}`);
    onFiltersChange(newFilters);
  };

  const handleClear = () => {
    const cleared = {
      cropId: "",
      districtId: "",
      status: "",
      from: "",
      to: "",
    };
    setFilters(cleared);
    router.push("/scientist/reports");
    onFiltersChange(cleared);
  };

  const hasActiveFilters = Object.values(filters).some((v) => v);

  return (
    <div className="flex flex-wrap gap-4 p-4 bg-card border rounded-lg">
      <div className="flex-1 min-w-[200px]">
        <Label className="block text-sm font-medium mb-1">
          {t("reports.crop")}
        </Label>
        <Select
          value={filters.cropId}
          onValueChange={(v) => handleChange("cropId", v)}
        >
          <SelectTrigger>
            <SelectValue placeholder={t("common.all")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">{t("common.all")}</SelectItem>
            {cropOptions.map((crop) => (
              <SelectItem key={crop.value} value={crop.value.toString()}>
                {crop.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex-1 min-w-[200px]">
        <Label className="block text-sm font-medium mb-1">
          {t("reports.district")}
        </Label>
        <Select
          value={filters.districtId}
          onValueChange={(v) => handleChange("districtId", v)}
        >
          <SelectTrigger>
            <SelectValue placeholder={t("common.all")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">{t("common.all")}</SelectItem>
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
      </div>

      <div className="flex-1 min-w-[180px]">
        <Label className="block text-sm font-medium mb-1">
          {t("reports.status")}
        </Label>
        <Select
          value={filters.status}
          onValueChange={(v) => handleChange("status", v)}
        >
          <SelectTrigger>
            <SelectValue placeholder={t("common.all")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">{t("common.all")}</SelectItem>
            <SelectItem value="submitted">
              {t("reports.status.submitted")}
            </SelectItem>
            <SelectItem value="under_review">
              {t("reports.status.under_review")}
            </SelectItem>
            <SelectItem value="sample_requested">
              {t("reports.status.sample_requested")}
            </SelectItem>
            <SelectItem value="resolved">
              {t("reports.status.resolved")}
            </SelectItem>
            <SelectItem value="closed">{t("reports.status.closed")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex-1 min-w-[180px]">
        <Label className="block text-sm font-medium mb-1">
          {t("reports.fromDate")}
        </Label>
        <Input
          type="date"
          value={filters.from}
          onChange={(e) => handleChange("from", e.target.value)}
          placeholder={t("reports.fromDate")}
        />
      </div>

      <div className="flex-1 min-w-[180px]">
        <Label className="block text-sm font-medium mb-1">
          {t("reports.toDate")}
        </Label>
        <Input
          type="date"
          value={filters.to}
          onChange={(e) => handleChange("to", e.target.value)}
          placeholder={t("reports.toDate")}
          max={new Date().toISOString().split("T")[0]}
        />
      </div>

      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleClear}
          className="self-end"
        >
          <X className="h-4 w-4 mr-1" />
          {t("reports.clearFilters") || "Clear filters"}
        </Button>
      )}
    </div>
  );
}
