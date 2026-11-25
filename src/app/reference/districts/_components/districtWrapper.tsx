"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, Plus, Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DistrictCard } from "./districtCard";
import Link from "next/link";

type District = {
  id: number;
  nameEn: string;
  nameNe: string | null;
  province: string | null;
};

type DistrictListProps = {
  initialDistricts: District[];
  valid: boolean;
};

export function DistrictList({
  initialDistricts,
  valid,
}: DistrictListProps) {
  const [search, setSearch] = useState("");

  const filteredDistricts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    if (!query) return initialDistricts;

    return initialDistricts.filter((district) =>
      [district.nameEn, district.nameNe, district.province, String(district.id)]
        .filter(Boolean)
        .some((value) => value!.toLocaleLowerCase().includes(query))
    );
  }, [initialDistricts, search]);

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
              href="/reference"
              className="group mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ChevronLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />
              Back to Reference
            </Link>

            <h2 className="text-2xl font-semibold tracking-tight">
              Districts
            </h2>
            <p className="text-sm text-muted-foreground">
              Browse and manage registered districts.
            </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search district, province..."
            className="pl-9 pr-9"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <p className="text-sm text-muted-foreground">
          Showing{" "}
          <span className="font-medium text-foreground">
            {filteredDistricts.length}
          </span>{" "}
          of {initialDistricts.length} districts
        </p>
      </div>

      {filteredDistricts.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDistricts.map((district) => (
            <DistrictCard
              key={district.id}
              district={district}
              valid={valid}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
          <Search className="mb-3 size-8 text-muted-foreground" />
          <h3 className="font-medium">No districts found</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Try another district name or province.
          </p>

          <Button
            variant="link"
            onClick={() => setSearch("")}
            className="mt-2"
          >
            Clear search
          </Button>
        </div>
      )}
    </section>
  );
}
