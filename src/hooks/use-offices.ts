"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "@/components/providers/translation-provider";

export interface District {
  id: number;
  nameEn: string;
  nameNe: string;
  province: string;
}

async function fetchOffices(): Promise<District[]> {
  const response = await fetch("/api/reference/offices");
  if (!response.ok) {
    throw new Error("Failed to fetch districts");
  }
  const data = await response.json();
  return data.data || [];
}

export function useDistricts() {
  const { locale } = useTranslations();

  const {
    data: offices = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["districts", locale],
    queryFn: fetchOffices,
    staleTime: 5 * 60 * 1000,
  });

  const options = offices.map((district) => ({
    value: district.id,
    label:
      locale === "ne" ? district.nameNe || district.nameEn : district.nameEn,
    nameEn: district.nameEn,
    nameNe: district.nameNe,
    province: district.province,
  }));

  return { offices, options, isLoading, error };
}
