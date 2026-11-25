"use client";

import { useQueryParams } from "@/hooks/use-search-params";
import { useEffect, useRef, useState } from "react";

const STATUSES = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "all", label: "All" },
];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const field = `h-11 rounded-lg border border-line bg-white px-4 text-ink ${focusRing}`;

export function CropFilter() {
  const { searchParams, setParams } = useQueryParams();

  const status = searchParams.get("status") ?? "active";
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
    const t = setTimeout(() => {
      lastSent.current = value;
      setParams({ q: value });
    }, 300);
    return () => clearTimeout(t);
  }, [q, urlQ, setParams]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search by English or Nepali name"
        aria-label="Search crops"
        className={`${field} flex-1`}
      />

      <div className="flex rounded-lg border border-line bg-white p-1">
        {STATUSES.map((s) => (
          <button
            key={s.value}
            type="button"
            aria-pressed={status === s.value}
            onClick={() => setParams({ status: s.value })}
            className={`h-9 rounded-md px-4 text-sm transition-colors duration-150 ${focusRing} ${
              status === s.value ? "bg-secondary text-primary" : "hover:bg-page"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <select
        value={sort}
        onChange={(e) => setParams({ sort: e.target.value })}
        aria-label="Sort order"
        className={field}
      >
        <option value="az">Name A to Z</option>
        <option value="za">Name Z to A</option>
      </select>
    </div>
  );
}
