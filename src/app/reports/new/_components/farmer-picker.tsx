"use client";

import { useState, useEffect } from "react";
import { Controller } from "react-hook-form";
import { Search, Loader2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/form-field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectScrollUpButton,
  SelectScrollDownButton,
} from "@/components/ui/select";
import { useFarmers } from "@/hooks/use-farmers";
import { useTranslations } from "@/components/providers/translation-provider";

interface FarmerPickerProps {
  form: any;
}

export function FarmerPicker({ form }: FarmerPickerProps) {
  const { t } = useTranslations();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const {
    options: farmerOptions,
    isLoading,
    total,
  } = useFarmers(debouncedSearch, page, 50);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const watchedFarmerId = form.watch("farmerId");

  const handleLoadMore = () => {
    if (!isLoading && hasMore) {
      setPage((prev) => prev + 1);
    }
  };

  return (
    <FormField
      label={t("reports.selectFarmer") + " *"}
      error={form.formState.errors.farmerId?.message}
      required
    >
      <Controller
        name="farmerId"
        control={form.control}
        render={({ field }) => (
          <Select onValueChange={field.onChange} defaultValue={field.value}>
            <SelectTrigger>
              <SelectValue
                placeholder={
                  t("reports.searchFarmerPlaceholder") ||
                  "Search for a farmer..."
                }
              />
            </SelectTrigger>
            <SelectContent position="popper">
              <div className="relative p-2 border-b">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder={
                    t("reports.searchFarmers") || "Search farmers..."
                  }
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                  disabled={isLoading}
                />
              </div>
              {farmerOptions.map((farmer) => (
                <SelectItem key={farmer.value} value={farmer.value.toString()}>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>{farmer.label}</span>
                  </div>
                </SelectItem>
              ))}
              {farmerOptions.length === 0 && !isLoading && (
                <div className="py-4 text-center text-sm text-muted-foreground">
                  {t("reports.noFarmersFound") || "No farmers found"}
                </div>
              )}
              {hasMore && (
                <div className="py-2 text-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleLoadMore}
                    disabled={isLoading}
                    className="w-full"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        {t("common.loading")}
                      </>
                    ) : (
                      t("reports.loadMore") || "Load more"
                    )}
                  </Button>
                </div>
              )}
            </SelectContent>
          </Select>
        )}
      />
      <p className="text-xs text-muted-foreground">
        {total}{" "}
        {t("reports.farmersAvailable") || "farmers available in your district"}
      </p>
    </FormField>
  );
}
