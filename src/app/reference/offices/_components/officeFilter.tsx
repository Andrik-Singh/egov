"use client";

import { useTranslations } from "@/components/providers/translation-provider";
import { useQueryParams } from "@/hooks/use-search-params";
import { OFFICE_LEVELS, levelLabel } from "@/types/offices";
import { useEffect, useState } from "react";
const field =
  "h-11 rounded-lg border border-[#DDE1E8] bg-white px-4 text-[#1C2540] focus-visible:outline-2 focus-visible:outline-[#1C2540]";

export function AgriOfficeFilter() {
  const { t } = useTranslations();
  const { searchParams, setParams } = useQueryParams();

  const level = searchParams.get("level") ?? "";
  const sort = searchParams.get("sort") ?? "az";
  const [q, setQ] = useState(searchParams.get("q") ?? "");

  useEffect(() => {
    const id = setTimeout(() => {
      if (q.trim() !== (searchParams.get("q") ?? "")) setParams({ q: q.trim() });
    }, 300);
    return () => clearTimeout(id);
  }, [q]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t("agriOffices.searchPlaceholder")}
        aria-label={t("agriOffices.searchLabel")}
        className={`${field} flex-1`}
      />

      <select
        value={level}
        onChange={(e) => setParams({ level: e.target.value })}
        aria-label={t("agriOffices.levelLabel")}
        className={field}
      >
        <option value="">{t("agriOffices.allLevels")}</option>
        {OFFICE_LEVELS.map((l) => (
          <option key={l} value={l}>
            {levelLabel(t, l)}
          </option>
        ))}
      </select>

      <select
        value={sort}
        onChange={(e) => setParams({ sort: e.target.value })}
        aria-label={t("agriOffices.sortLabel")}
        className={field}
      >
        <option value="az">{t("agriOffices.sortAz")}</option>
        <option value="za">{t("agriOffices.sortZa")}</option>
      </select>
    </div>
  );
}
