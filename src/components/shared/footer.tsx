"use client";

import { useTranslations } from "@/hooks/use-translations";

export function Footer() {
  const { t } = useTranslations();

  return (
    <footer className="border-t py-6 mt-auto">
      <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
        <p>National Plant Pathology Research Centre (NPPRC), NARC, Nepal</p>
        <p>Disease Reporting and Early Warning System</p>
      </div>
    </footer>
  );
}
