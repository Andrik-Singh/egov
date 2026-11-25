"use client";

import { MapPin, Pencil } from "lucide-react";

import { useTranslations } from "@/hooks/use-translations";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type District = {
  id: number;
  nameEn: string;
  nameNe: string | null;
  province: string | null;
};

type DistrictCardProps = {
  district: District;
  valid: boolean;
};

export function DistrictCard({
  district,
  valid,
}: DistrictCardProps) {
  const { locale } = useTranslations();

  const isNepali = locale === "ne";

  const primaryName = isNepali
    ? district.nameNe || district.nameEn
    : district.nameEn || district.nameNe;

  const secondaryName = isNepali
    ? district.nameEn
    : district.nameNe;

  return (
    <Card className="group transition-shadow hover:shadow-md">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <MapPin className="size-5" />
          </div>

          <div className="min-w-0 space-y-1">
            <CardTitle className="truncate text-base">
              {primaryName}
            </CardTitle>

            {secondaryName && (
              <p className="truncate text-sm text-muted-foreground">
                {secondaryName}
              </p>
            )}
          </div>
        </div>

        <Badge variant="outline" className="shrink-0">
          #{district.id}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="rounded-lg bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground">
            {isNepali ? "प्रदेश" : "Province"}
          </p>

          <p className="mt-1 text-sm font-medium">
            {district.province || "—"}
          </p>
        </div>

        {valid && (
          <div className="flex justify-end border-t pt-3">
            <Button
              size="sm"
              variant="outline"
            >
              <Pencil className="mr-2 size-3.5" />
              {isNepali ? "सम्पादन" : "Edit"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
