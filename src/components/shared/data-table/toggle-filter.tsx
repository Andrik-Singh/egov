"use client";

import { Switch } from "@/components/ui/switch";
import { useQueryParams } from "@/hooks/use-search-params";

interface ToggleFilterProps {
  label: string;
  paramKey: string;
}

export function ToggleFilter({ label, paramKey }: ToggleFilterProps) {
  const { searchParams, setParams } = useQueryParams();
  const checked = searchParams.get(paramKey) === "true";

  return (
    <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
      <span>{label}</span>
      <Switch
        checked={checked}
        onCheckedChange={(v) => setParams({ [paramKey]: v ? "true" : null })}
      />
    </label>
  );
}
