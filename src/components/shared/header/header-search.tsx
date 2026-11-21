// components/header/header-search.tsx
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useTranslations } from "@/components/providers/translation-provider";
import { cn } from "@/lib/utils";

// Replace with your real services, or load them from your API.
const SERVICES = [
  { title: "Vehicle registration", href: "/services/vehicle-registration" },
  { title: "Driving licence renewal", href: "/services/licence-renewal" },
  { title: "Ownership transfer", href: "/services/ownership-transfer" },
  { title: "Tax clearance", href: "/services/tax-clearance" },
];

/** The field-looking button in the header that opens the palette. */
export function SearchTrigger({
  onClick,
  className,
}: {
  onClick: () => void;
  className?: string;
}) {
  const { t } = useTranslations();

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-10 w-full items-center gap-2 rounded-lg border bg-background px-3 text-sm text-muted-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <Search className="size-4" strokeWidth={1.5} aria-hidden="true" />
      <span className="flex-1 truncate text-start">{t("searchServices")}</span>
      <kbd className="rounded border px-1.5 py-0.5 text-xs">Ctrl K</kbd>
    </button>
  );
}

export function SearchCommand({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { t } = useTranslations();

  // Ctrl/Cmd + K toggles the palette
  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        onOpenChange(!open);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  function go(href: string) {
    onOpenChange(false);
    router.push(href);
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder={t("searchServices")} />
      <CommandList>
        <CommandEmpty>{t("noResults")}</CommandEmpty>
        <CommandGroup heading={t("services")}>
          {SERVICES.map((service) => (
            <CommandItem
              key={service.href}
              value={service.title}
              onSelect={() => go(service.href)}
            >
              {service.title}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
