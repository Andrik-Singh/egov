"use client";

import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useQueryParams } from "@/hooks/use-search-params";

export type FilterOption = { value: string; label: string };

interface FilterDropdownProps {
  label: string;
  menuLabel?: string;
  paramKey: string;
  options: FilterOption[];
  allLabel?: string;
}

export function FilterDropdown({
  label,
  menuLabel,
  paramKey,
  options,
  allLabel = "All",
}: FilterDropdownProps) {
  const { searchParams, setParams } = useQueryParams();
  const current = searchParams.get(paramKey) ?? "all";

  if (options.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="h-10 rounded-full">
          <SlidersHorizontal className="size-4" />
          {label}
          {current !== "all" && (
            <span className="size-1.5 rounded-full bg-primary" />
          )}
          <ChevronDown className="size-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="max-h-80 w-56 overflow-y-auto"
      >
        <DropdownMenuLabel>{menuLabel ?? label}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={current}
          onValueChange={(v) =>
            setParams({ [paramKey]: v === "all" ? null : v })
          }
        >
          <DropdownMenuRadioItem value="all">{allLabel}</DropdownMenuRadioItem>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value}>
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
