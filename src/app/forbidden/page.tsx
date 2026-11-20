"use client";

import Link from "next/link";
import { useTranslations } from "@/components/providers/translation-provider";

export default function Forbidden() {
  const { t } = useTranslations();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background text-foreground">
      <h2 className="text-2xl font-bold mb-4">
        {t("errors.forbidden")}
      </h2>

      <p className="mb-4 text-muted-foreground">
        {t("errors.forbiddenDesc")}
      </p>

      <Link href="/" className="text-primary underline">
        {t("common.backToHome")}
      </Link>
    </main>
  );
}
