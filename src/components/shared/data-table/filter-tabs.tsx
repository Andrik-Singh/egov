"use client";

import { useQueryParams } from "@/hooks/use-search-params";
import { cn } from "@/lib/utils";

export type TabOption = { value: string; label: string };

interface FilterTabsProps {
  tabs: TabOption[];
  paramKey: string;
  allValue?: string;
  total?: number;
}

export function FilterTabs({
  tabs,
  paramKey,
  allValue = "all",
  total,
}: FilterTabsProps) {
  const { searchParams, setParams } = useQueryParams();
  const active = searchParams.get(paramKey) ?? allValue;

  return (
    <div
      role="tablist"
      className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-muted p-1"
    >
      {tabs.map((tab) => {
        const isActive = tab.value === active;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() =>
              setParams({
                [paramKey]: tab.value === allValue ? null : tab.value,
              })
            }
            className={cn(
              "flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              isActive
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
            {isActive && total !== undefined && (
              <span className="rounded-full bg-primary/10 px-1.5 text-[10px] font-semibold text-primary">
                {total}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
