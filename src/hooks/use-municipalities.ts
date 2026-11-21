"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "@/components/providers/translation-provider";

export interface Municipality {
  id: number;
  districtId: number;
  nameEn: string;
  nameNe: string;
  type: string;
}

async function fetchMunicipalities(
  districtId: number,
): Promise<Municipality[]> {
  if (!districtId) return [];
  const response = await fetch(
    `/api/reference/municipalities?districtId=${districtId}`,
  );
  if (!response.ok) {
    throw new Error("Failed to fetch municipalities");
  }
  const data = await response.json();
  return data.data || [];
}

export function useMunicipalities(districtId: number) {
  const { locale } = useTranslations();

  const {
    data: municipalities = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["municipalities", districtId, locale],
    queryFn: () => fetchMunicipalities(districtId),
    enabled: !!districtId,
    staleTime: 5 * 60 * 1000,
  });

  const options = municipalities.map((muni) => ({
    value: muni.id,
    label: locale === "ne" ? muni.nameNe || muni.nameEn : muni.nameEn,
    nameEn: muni.nameEn,
    nameNe: muni.nameNe,
    type: muni.type,
  }));

  return { municipalities, options, isLoading, error };
}
