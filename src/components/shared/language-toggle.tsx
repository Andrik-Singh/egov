"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CheckIcon, GlobeIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter, usePathname } from "next/navigation";

export function LanguageToggle() {
  const pathname = usePathname();
  const router = useRouter();

  // Simple language toggle for demonstration
  const switchLanguage = () => {
    // In a real implementation, this would change the locale
    router.push(pathname);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <Button variant="outline" size="sm" className="gap-1 h-9 px-3">
          <HugeiconsIcon icon={GlobeIcon} className="size-4" />
          <span className="hidden sm:inline">ने</span>
          <HugeiconsIcon icon={GlobeIcon} className="size-4 sm:hidden" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem
          onSelect={() => switchLanguage()}
          className="flex items-center gap-2"
        >
          <HugeiconsIcon icon={CheckIcon} className="size-4 text-primary" />
          <span>नेपाली</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => switchLanguage()}
          className="flex items-center gap-2"
        >
          <HugeiconsIcon icon={CheckIcon} className="size-4" />
          <span>English</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
