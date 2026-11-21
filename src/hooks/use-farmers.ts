"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "@/components/providers/translation-provider";

export interface Farmer {
  id: number;
  fullName: string;
  phone: string;
  districtId: number;
  municipalityId: number | null;
  wardNo: number | null;
  language: "ne" | "en";
  smsOptIn: boolean;
  status: "active" | "inactive";
  registeredBy: string;
  hasLogin: boolean;
}

async function fetchFarmers(searchParams: {
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ data: Farmer[]; total: number; page: number; pageSize: number }> {
  const params = new URLSearchParams();
  if (searchParams.search) params.set("search", searchParams.search);
  if (searchParams.page) params.set("page", searchParams.page.toString());
  if (searchParams.pageSize)
    params.set("pageSize", searchParams.pageSize.toString());

  const response = await fetch(`/api/farmers?${params.toString()}`);
  if (!response.ok) {
    throw new Error("Failed to fetch farmers");
  }
  return response.json();
}

export function useFarmers(
  search: string = "",
  page: number = 1,
  pageSize: number = 50,
) {
  const { locale } = useTranslations();

  const { data, isLoading, error } = useQuery({
    queryKey: ["farmers", search, page, pageSize, locale],
    queryFn: () => fetchFarmers({ search, page, pageSize }),
    staleTime: 30 * 1000,
  });

  const farmers = data?.data || [];
  const options = farmers.map((farmer) => ({
    value: farmer.id,
    label: `${farmer.fullName} (${farmer.phone})`,
    fullName: farmer.fullName,
    phone: farmer.phone,
  }));

  return {
    farmers,
    options,
    total: data?.total || 0,
    page: data?.page || 1,
    pageSize: data?.pageSize || pageSize,
    isLoading,
    error,
  };
}
