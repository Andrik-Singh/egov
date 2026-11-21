"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslations } from "@/components/providers/translation-provider";
import { HeaderIconButton } from "./header-icon-button";
import { setLocale } from "@/components/locale-initializer";

const OPTIONS = [
  { code: "ne", label: "नेपाली" },
  { code: "en", label: "English" },
] as const;

export function LanguageSwitcher() {
  const router = useRouter();
  const { t, locale } = useTranslations();
  const [isPending, startTransition] = useTransition();

  function handleChange(next: string) {
    if (next === locale) return;
    startTransition(async () => {
      await setLocale(next);
      router.refresh();
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <HeaderIconButton label={t("language")} disabled={isPending}>
          <Languages className="size-5" strokeWidth={1.5} aria-hidden="true" />
        </HeaderIconButton>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuRadioGroup value={locale} onValueChange={handleChange}>
          {OPTIONS.map((option) => (
            <DropdownMenuRadioItem
              key={option.code}
              value={option.code}
              lang={option.code}
              className="min-h-10"
            >
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
