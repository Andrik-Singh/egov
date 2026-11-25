"use client";

import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useQueryParams } from "@/hooks/use-search-params";
import { MUNI_TYPES, MUNI_TYPE_LABELS } from "@/types/municipalty";
import { useTranslations } from "@/components/providers/translation-provider";

const focus = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink";
const cell = `h-12 bg-transparent px-4 text-ink sm:w-52 ${focus}`;

export function MunicipalityFilter() {
  const { t } = useTranslations();
  const { searchParams, setParams } = useQueryParams();

  const type = searchParams.get("type") ?? "";
  const sort = searchParams.get("sort") ?? "az";
  const urlQ = searchParams.get("q") ?? "";

  const [q, setQ] = useState(urlQ);
  const lastSent = useRef(urlQ);

  useEffect(() => {
    if (urlQ !== lastSent.current) {
      lastSent.current = urlQ;
      setQ(urlQ);
    }
  }, [urlQ]);

  useEffect(() => {
    const value = q.trim();
    if (value === urlQ) return;
    const timer = setTimeout(() => {
      lastSent.current = value;
      setParams({ q: value });
    }, 300);
    return () => clearTimeout(timer);
  }, [q, urlQ, setParams]);

  function typeLabel(value: (typeof MUNI_TYPES)[number]) {
    const key = `municipalities.type.${value}`;
    const label = t(key);
    return label === key ? MUNI_TYPE_LABELS[value] : label;
  }

  return (
    <div className="flex flex-col divide-y divide-line overflow-hidden rounded-lg border border-line bg-white sm:flex-row sm:divide-x sm:divide-y-0">
      <div className="relative flex flex-1 items-center">
        <Search className="pointer-events-none absolute start-4 size-4 text-muted" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("municipalities.searchPlaceholder")}
          aria-label={t("municipalities.searchAria")}
          className={`h-12 w-full bg-transparent pe-4 ps-11 text-ink ${focus}`}
        />
      </div>

      <select
        value={type}
        onChange={(e) => setParams({ type: e.target.value })}
        aria-label={t("municipalities.typeAria")}
        className={cell}
      >
        <option value="">{t("municipalities.allTypes")}</option>
        {MUNI_TYPES.map((value) => (
          <option key={value} value={value}>
            {typeLabel(value)}
          </option>
        ))}
      </select>

      <select
        value={sort}
        onChange={(e) => setParams({ sort: e.target.value })}
        aria-label={t("municipalities.sortAria")}
        className={cell}
      >
        <option value="az">A-Z</option>
        <option value="za">Z-A</option>
      </select>
    </div>
  );
}
