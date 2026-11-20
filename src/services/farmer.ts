/**
 * Frontend service functions for farmer management.
 * These are thin HTTP clients that call the backend API routes.
 * All data fetching happens via session cookies for authentication.
 */

import type {
  FarmerDetail,
  FarmerListItem,
  PaginatedFarmers,
} from "@/server/services/farmer";

// Types for API requests
export type FarmerRegistrationData = {
  fullName: string;
  phone: string;
  districtId: number;
  municipalityId?: number | null;
  wardNo?: number | null;
  language?: "ne" | "en";
  smsOptIn?: boolean;
};

export type ProfileUpdateData = {
  name?: string;
  phone?: string;
  districtId?: number;
  municipalityId?: number | null;
  wardNo?: number | null;
  language?: "ne" | "en";
  smsOptIn?: boolean;
};

// Types for API responses
interface ApiSuccessResponse<T> {
  data: T;
}

interface PaginatedResponse<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string[]>;
  };
}

// User profile types
export type UserRole =
  | "farmer"
  | "office"
  | "lab"
  | "scientist"
  | "info"
  | "admin";

export type UserWithProfile = {
  user: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
    phoneNumber?: string | null;
    phoneNumberVerified?: boolean;
  };
  roles: UserRole[];
  farmer?: {
    farmerId: number;
    fullName: string;
    phone: string;
    districtId: number;
    municipalityId?: number | null;
    wardNo?: number | null;
    language: "ne" | "en";
    smsOptIn: boolean;
    status: "active" | "inactive";
  } | null;
  staff?: {
    officeId?: number | null;
    districtId: number;
    designation?: string | null;
  } | null;
};

// Types for reference data
export type District = {
  id: number;
  nameEn: string;
  nameNe: string | null;
  province: string;
};

export type Municipality = {
  id: number;
  districtId: number;
  nameEn: string;
  nameNe: string | null;
  type:
    | "metropolitan"
    | "sub_metropolitan"
    | "municipality"
    | "rural_municipality";
};

export type Office = {
  id: number;
  name: string;
  level: "npprc" | "district" | "municipal" | "sub_office" | "other";
  districtId: number;
  municipalityId?: number | null;
  phone?: string | null;
  whatsappNo?: string | null;
  email?: string | null;
  address?: string | null;
};

/**
 * Helper to parse API responses and handle errors.
 * Returns the data property from the response.
 */
async function fetchAPI<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    credentials: "include", // Include session cookies
  });

  if (!response.ok) {
    const error: ApiErrorResponse = await response.json();
    const err = new Error(error.error.message || "API Error") as Error & {
      status: number;
      error: ApiErrorResponse;
    };
    err.status = response.status;
    err.error = error;
    throw err;
  }

  const data = (await response.json()) as ApiSuccessResponse<T>;
  return data.data;
}

// ============================================================================
// Farmer API Services
// ============================================================================

/**
 * Register a new farmer (office-assisted registration).
 * Requires authentication as office or admin.
 */
export async function registerFarmer(
  data: FarmerRegistrationData,
): Promise<{ farmerId: number }> {
  return fetchAPI<{ farmerId: number }>(`/api/farmers`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
}

/**
 * Get a paginated list of farmers with optional filters.
 * Office users see only farmers in their district.
 */
export async function listFarmers(
  filters: {
    search?: string;
    districtId?: number;
    municipalityId?: number;
    status?: "active" | "inactive";
    hasLogin?: boolean;
    page?: number;
    pageSize?: number;
  } = {},
): Promise<PaginatedFarmers> {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.districtId) params.set("districtId", String(filters.districtId));
  if (filters.municipalityId)
    params.set("municipalityId", String(filters.municipalityId));
  if (filters.status) params.set("status", filters.status);
  if (filters.hasLogin !== undefined)
    params.set("hasLogin", String(filters.hasLogin));
  if (filters.page) params.set("page", String(filters.page));
  if (filters.pageSize) params.set("pageSize", String(filters.pageSize));

  const url = `/api/farmers${params.toString() ? `?${params}` : ""}`;
  const response = await fetch(url, {
    credentials: "include",
  });

  if (!response.ok) {
    const error: ApiErrorResponse = await response.json();
    const err = new Error(error.error.message || "API Error") as Error & {
      status: number;
      error: ApiErrorResponse;
    };
    err.status = response.status;
    err.error = error;
    throw err;
  }

  const data = (await response.json()) as PaginatedResponse<FarmerListItem>;
  return {
    data: data.data,
    page: data.page,
    pageSize: data.pageSize,
    total: data.total,
    totalPages: data.totalPages,
  };
}

/**
 * Get a single farmer by ID.
 * Authorization is enforced server-side.
 */
export async function getFarmer(
  farmerId: number,
): Promise<FarmerDetail | null> {
  return fetchAPI<FarmerDetail | null>(`/api/farmers/${farmerId}`);
}

/**
 * Update a farmer's profile.
 * Returns void on success.
 */
export async function updateFarmer(
  farmerId: number,
  data: ProfileUpdateData,
): Promise<void> {
  await fetchAPI<void>(`/api/farmers/${farmerId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
}

/**
 * Link a user account to a farmer record.
 * Requires authentication as office or admin.
 */
export async function linkUserToFarmer(
  farmerId: number,
  userId: string,
): Promise<void> {
  await fetchAPI<void>(`/api/farmers/${farmerId}/link-user`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ userId }),
  });
}

// ============================================================================
// Reference Data Services
// ============================================================================

/**
 * Get all districts (public endpoint).
 */
export async function listDistricts(): Promise<District[]> {
  return fetchAPI<District[]>(`/api/reference/districts`);
}

/**
 * Get municipalities for a district (public endpoint).
 */
export async function listMunicipalities(
  districtId: number,
): Promise<Municipality[]> {
  return fetchAPI<Municipality[]>(
    `/api/reference/municipalities?districtId=${districtId}`,
  );
}

/**
 * Get the agricultural office directory (public endpoint).
 */
export async function listOffices(districtId?: number): Promise<Office[]> {
  const url = districtId
    ? `/api/reference/offices?districtId=${districtId}`
    : `/api/reference/offices`;
  return fetchAPI<Office[]>(url);
}

// ============================================================================
// User Profile Services
// ============================================================================

/**
 * Get the current user's profile including farmer and staff profiles.
 */
export async function getMyProfile(): Promise<UserWithProfile> {
  return fetchAPI<UserWithProfile>(`/api/me`);
}

/**
 * Update the current user's profile.
 * Returns void on success.
 */
export async function updateMyProfile(data: ProfileUpdateData): Promise<void> {
  await fetchAPI<void>(`/api/me`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
}
