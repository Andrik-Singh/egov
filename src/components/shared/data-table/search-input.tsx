"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useQueryParams } from "@/hooks/use-search-params";

interface SearchInputProps {
  placeholder?: string;
  paramKey?: string;
  debounceMs?: number;
}

export function SearchInput({
  placeholder = "Search",
  paramKey = "search",
  debounceMs = 400,
}: SearchInputProps) {
  const { searchParams, setParams } = useQueryParams();
  const current = searchParams.get(paramKey) ?? "";
  const [value, setValue] = useState(current);

  useEffect(() => {
    if (value === current) return;
    const id = setTimeout(
      () => setParams({ [paramKey]: value.trim() || null }),
      debounceMs,
    );
    return () => clearTimeout(id);
  }, [value, current, paramKey, debounceMs, setParams]);

  return (
    <div className="relative min-w-[220px] flex-1">
      <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className="h-11 rounded-full border-0 bg-muted pl-11 shadow-none"
      />
    </div>
  );
}
