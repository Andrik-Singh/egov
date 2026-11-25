"use client";

import Link from "next/link";

import { useTranslations } from "@/components/providers/translation-provider";
import { LogoMark } from "./logo-mark";

export function HeaderBrand() {
  const { t } = useTranslations();

  return (
    <Link
      href="/"
      className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <LogoMark />
      <span className="hidden text-lg font-semibold leading-6 md:inline">
        {t("app.name")}
      </span>
    </Link>
  );
}
