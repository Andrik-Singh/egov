"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "@/components/providers/translation-provider";

export interface Crop {
  id: number;
  nameEn: string;
  nameNe: string;
  isActive: boolean;
}

async function fetchCrops(): Promise<Crop[]> {
  const response = await fetch("/api/reference/crops");
  if (!response.ok) {
    throw new Error("Failed to fetch crops");
  }
  const data = await response.json();
  return data.data || [];
}

export function useCrops() {
  const { t, locale } = useTranslations();

  const {
    data: crops = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["crops", locale],
    queryFn: fetchCrops,
    staleTime: 5 * 60 * 1000,
  });

  const options = crops.map((crop) => ({
    value: crop.id,
    label: locale === "ne" ? crop.nameNe || crop.nameEn : crop.nameEn,
    nameEn: crop.nameEn,
    nameNe: crop.nameNe,
  }));

  return { crops, options, isLoading, error };
}
