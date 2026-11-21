"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "@/components/providers/translation-provider";

export interface Report {
  id: number;
  reportCode: string;
  farmerId: number;
  enteredBy: string;
  cropId: number;
  suspectedDiseaseId: number | null;
  symptomsText: string;
  severity: "low" | "moderate" | "high" | "unknown";
  observedOn: string;
  districtId: number;
  municipalityId: number | null;
  wardNo: number | null;
  latitude: number | null;
  longitude: number | null;
  channel: "web" | "sms" | "office_assisted";
  status:
    | "submitted"
    | "under_review"
    | "sample_requested"
    | "resolved"
    | "closed";
  assignedTo: string | null;
  resolutionNote: string | null;
  createdAt: string;
  updatedAt: string;
  farmer?: {
    fullName: string;
    phone: string;
  };
  crop?: {
    nameEn: string;
    nameNe: string;
  };
  photos?: Array<{
    id: number;
    storageKey: string;
    mimeType: string;
    fileSizeKb: number;
    caption: string | null;
  }>;
}

export interface ReportsResponse {
  data: Report[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ReportFilters {
  cropId?: number;
  districtId?: number;
  status?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

async function fetchReports(
  filters: ReportFilters = {},
): Promise<ReportsResponse> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, value.toString());
    }
  });

  const response = await fetch(`/api/reports?${params.toString()}`);
  if (!response.ok) {
    throw new Error("Failed to fetch reports");
  }
  return response.json();
}

export function useReports(filters: ReportFilters = {}) {
  const { locale } = useTranslations();

  const queryKey = ["reports", filters, locale] as const;

  const { data, isLoading, error, refetch } = useQuery({
    queryKey,
    queryFn: () => fetchReports(filters),
    staleTime: 30 * 1000,
  });

  const fetchPage = (page: number, pageSize?: number) => {
    return fetchReports({ ...filters, page, pageSize });
  };

  return {
    reports: data?.data || [],
    total: data?.total || 0,
    page: data?.page || 1,
    pageSize: data?.pageSize || 20,
    isLoading,
    error,
    refetch,
    fetchPage,
  };
}

async function fetchReport(id: number): Promise<Report> {
  const response = await fetch(`/api/reports/${id}`);
  if (!response.ok) {
    throw new Error("Failed to fetch report");
  }
  const data = await response.json();
  return data.data;
}

export function useReport(id: number) {
  const { locale } = useTranslations();

  const {
    data: report,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["report", id, locale],
    queryFn: () => fetchReport(id),
    enabled: !!id,
    staleTime: 30 * 1000,
  });

  return { report, isLoading, error };
}
