import { and, count, eq, ilike, isNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  farmers,
  staffProfiles,
  userRoles,
  districts,
  municipalities,
} from "@/lib/db/schema/business-schema";
import { user } from "@/lib/db/schema/auth-schema";
import { requireRole, requireDistrictScope, getRoles } from "@/lib/session";
import type { AppRole } from "@/lib/permissions";

/** Result shape for farmer list. */
export type FarmerListItem = {
  farmerId: number;
  fullName: string;
  phone: string;
  districtId: number;
  districtNameEn: string | null;
  districtNameNe: string | null;
  municipalityId: number | null;
  municipalityNameEn: string | null;
  municipalityNameNe: string | null;
  wardNo: number | null;
  language: "ne" | "en";
  smsOptIn: boolean;
  status: "active" | "inactive";
  registeredBy: string | null;
  registeredByName: string | null;
  hasLogin: boolean;
  createdAt: Date;
};

/** Result shape for farmer detail. */
export type FarmerDetail = FarmerListItem & {
  userId: string | null;
  updatedAt: Date;
};

/** Filters for listing farmers. */
export type FarmerFilters = {
  search?: string;
  districtId?: number;
  municipalityId?: number;
  status?: "active" | "inactive";
  hasLogin?: boolean;
  page?: number;
  pageSize?: number;
};

/** Paginated result. */
export type PaginatedFarmers = {
  data: FarmerListItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

/**
 * Register a farmer without login (office-assisted).
 * BR-04: Office user can only register farmers in their district.
 * FR-01.2: Phone must be unique.
 * BR-06: Created farmer has userId = null (cannot log in).
 */
export async function registerFarmer(data: {
  fullName: string;
  phone: string;
  districtId: number;
  municipalityId?: number;
  wardNo?: number;
  language?: "ne" | "en";
  smsOptIn?: boolean;
  registeredBy: string; // userId of the office user
}): Promise<{ farmerId: number }> {
  // Check phone uniqueness
  const existing = await db
    .select({ id: farmers.id })
    .from(farmers)
    .where(eq(farmers.phone, data.phone))
    .limit(1);

  if (existing.length > 0) {
    throw new Error("PHONE_EXISTS");
  }

  // Verify the registering user is an office user and get their district scope
  const roles = await getRoles(data.registeredBy);
  const isAdmin = roles.includes("admin");
  if (!isAdmin && !roles.includes("office")) {
    throw new Error("FORBIDDEN");
  }

  // Office users are scoped to their own district; admin is not
  if (!isAdmin) {
    const profile = await db
      .select({ districtId: staffProfiles.districtId })
      .from(staffProfiles)
      .where(eq(staffProfiles.userId, data.registeredBy))
      .limit(1);

    if (profile.length === 0 || profile[0].districtId === null) {
      throw new Error("FORBIDDEN_DISTRICT");
    }
    if (profile[0].districtId !== data.districtId) {
      throw new Error("FORBIDDEN_DISTRICT");
    }
  }

  const result = await db
    .insert(farmers)
    .values({
      fullName: data.fullName,
      phone: data.phone,
      districtId: data.districtId,
      municipalityId: data.municipalityId,
      wardNo: data.wardNo,
      language: data.language ?? "ne",
      smsOptIn: data.smsOptIn ?? true,
      registeredBy: data.registeredBy,
      status: "active",
    })
    .returning({ farmerId: farmers.id });

  return { farmerId: result[0].farmerId };
}

/**
 * List farmers with filters and pagination.
 * Office users see only farmers in their district (BR-04).
 * Other roles (scientist, admin) see all.
 */
export async function listFarmers(
  requesterId: string,
  filters: FarmerFilters = {},
): Promise<PaginatedFarmers> {
  const roles = await getRoles(requesterId);
  const isOffice = roles.includes("office");
  const isAdmin = roles.includes("admin");
  const isScientist = roles.includes("scientist");

  let districtScope: number | null = null;
  if (isOffice) {
    const profile = await db
      .select({ districtId: staffProfiles.districtId })
      .from(staffProfiles)
      .where(eq(staffProfiles.userId, requesterId))
      .limit(1);
    districtScope = profile[0]?.districtId ?? null;
  }

  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 20;
  const offset = (page - 1) * pageSize;

  // Build where conditions
  const conditions = [];

  if (filters.search) {
    conditions.push(
      or(
        ilike(farmers.fullName, `%${filters.search}%`),
        ilike(farmers.phone, `%${filters.search}%`),
      ),
    );
  }

  if (filters.districtId) {
    conditions.push(eq(farmers.districtId, filters.districtId));
  } else if (isOffice && districtScope !== null) {
    // Office users are scoped to their district unless admin overrides
    conditions.push(eq(farmers.districtId, districtScope));
  }

  if (filters.municipalityId) {
    conditions.push(eq(farmers.municipalityId, filters.municipalityId));
  }

  if (filters.status) {
    conditions.push(eq(farmers.status, filters.status));
  }

  if (filters.hasLogin !== undefined) {
    if (filters.hasLogin) {
      conditions.push(sql`${farmers.userId} IS NOT NULL`);
    } else {
      conditions.push(isNull(farmers.userId));
    }
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // Get total count
  const totalResult = await db
    .select({ count: count() })
    .from(farmers)
    .where(whereClause);
  const total = totalResult[0]?.count ?? 0;

  // Get paginated data with joins
  const data = await db
    .select({
      farmerId: farmers.id,
      fullName: farmers.fullName,
      phone: farmers.phone,
      districtId: farmers.districtId,
      districtNameEn: districts.nameEn,
      districtNameNe: districts.nameNe,
      municipalityId: farmers.municipalityId,
      municipalityNameEn: municipalities.nameEn,
      municipalityNameNe: municipalities.nameNe,
      wardNo: farmers.wardNo,
      language: farmers.language,
      smsOptIn: farmers.smsOptIn,
      status: farmers.status,
      registeredBy: farmers.registeredBy,
      hasLogin: sql<boolean>`${farmers.userId} IS NOT NULL`.as("has_login"),
      createdAt: farmers.createdAt,
    })
    .from(farmers)
    .leftJoin(districts, eq(farmers.districtId, districts.id))
    .leftJoin(municipalities, eq(farmers.municipalityId, municipalities.id))
    .where(whereClause)
    .orderBy(farmers.createdAt)
    .limit(pageSize)
    .offset(offset);

  // Fetch registeredBy names separately to avoid complex join
  const registeredByIds = [
    ...new Set(
      data.map((d) => d.registeredBy).filter((id): id is string => id !== null),
    ),
  ];
  const userNames = new Map<string, string>();

  if (registeredByIds.length > 0) {
    const users = await db
      .select({ id: user.id, name: user.name })
      .from(user)
      .where(
        sql`${user.id} IN (${sql.join(
          registeredByIds.map((id) => sql`${id}`),
          sql`, `,
        )})`,
      );
    for (const u of users) {
      userNames.set(u.id, u.name ?? "");
    }
  }

  const enrichedData = data.map((d) => ({
    ...d,
    registeredByName: d.registeredBy
      ? (userNames.get(d.registeredBy) ?? null)
      : null,
  }));

  return {
    data: enrichedData,
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

/**
 * Get a single farmer by ID.
 * Authorization: farmer sees own, office sees district, scientist/admin see all.
 */
export async function getFarmer(
  requesterId: string,
  farmerId: number,
): Promise<FarmerDetail | null> {
  const farmer = await db
    .select({
      farmerId: farmers.id,
      userId: farmers.userId,
      fullName: farmers.fullName,
      phone: farmers.phone,
      districtId: farmers.districtId,
      districtNameEn: districts.nameEn,
      districtNameNe: districts.nameNe,
      municipalityId: farmers.municipalityId,
      municipalityNameEn: municipalities.nameEn,
      municipalityNameNe: municipalities.nameNe,
      wardNo: farmers.wardNo,
      language: farmers.language,
      smsOptIn: farmers.smsOptIn,
      status: farmers.status,
      registeredBy: farmers.registeredBy,
      createdAt: farmers.createdAt,
      updatedAt: farmers.updatedAt,
    })
    .from(farmers)
    .leftJoin(districts, eq(farmers.districtId, districts.id))
    .leftJoin(municipalities, eq(farmers.municipalityId, municipalities.id))
    .where(eq(farmers.id, farmerId))
    .limit(1);

  if (farmer.length === 0) return null;

  const f = farmer[0];

  // Authorization check
  const roles = await getRoles(requesterId);
  const isFarmer = roles.includes("farmer");
  const isOffice = roles.includes("office");
  const isScientist = roles.includes("scientist");
  const isAdmin = roles.includes("admin");

  if (isFarmer) {
    // Farmer can only see their own record (linked by userId)
    if (f.userId !== requesterId) {
      throw new Error("FORBIDDEN");
    }
  } else if (isOffice) {
    // Office can only see farmers in their district
    await requireDistrictScope(requesterId, f.districtId);
  }
  // Scientist and admin can see all

  // Get registeredBy name
  let registeredByName: string | null = null;
  if (f.registeredBy) {
    const u = await db
      .select({ name: user.name })
      .from(user)
      .where(eq(user.id, f.registeredBy))
      .limit(1);
    registeredByName = u[0]?.name ?? null;
  }

  return {
    ...f,
    hasLogin: f.userId !== null,
    registeredByName,
  };
}

/**
 * Update farmer profile.
 * Authorization: farmer updates own, office updates in district, admin updates all.
 */
export async function updateFarmer(
  requesterId: string,
  farmerId: number,
  data: {
    fullName?: string;
    phone?: string;
    districtId?: number;
    municipalityId?: number;
    wardNo?: number | null;
    language?: "ne" | "en";
    smsOptIn?: boolean;
    status?: "active" | "inactive";
  },
): Promise<void> {
  const farmer = await getFarmer(requesterId, farmerId);
  if (!farmer) throw new Error("NOT_FOUND");

  const roles = await getRoles(requesterId);
  const isFarmer = roles.includes("farmer");
  const isOffice = roles.includes("office");
  const isAdmin = roles.includes("admin");

  // Phone uniqueness check if changing phone
  if (data.phone && data.phone !== farmer.phone) {
    const existing = await db
      .select({ id: farmers.id })
      .from(farmers)
      .where(eq(farmers.phone, data.phone))
      .limit(1);
    if (existing.length > 0) {
      throw new Error("PHONE_EXISTS");
    }
  }

  // Office users cannot change district
  if (
    isOffice &&
    !isAdmin &&
    data.districtId &&
    data.districtId !== farmer.districtId
  ) {
    throw new Error("FORBIDDEN_DISTRICT");
  }

  // Office users can only update farmers in their district
  if (isOffice && !isAdmin) {
    await requireDistrictScope(requesterId, farmer.districtId);
  }

  // Farmers can only update certain fields
  if (isFarmer && !isAdmin && !isOffice) {
    const allowedFields = [
      "fullName",
      "phone",
      "municipalityId",
      "wardNo",
      "language",
      "smsOptIn",
    ];
    const hasDisallowed = Object.keys(data).some(
      (k) => !allowedFields.includes(k),
    );
    if (hasDisallowed) throw new Error("FORBIDDEN");
  }

  await db.update(farmers).set(data).where(eq(farmers.id, farmerId));
}

/**
 * Link a login account to an existing farmer (BR-06).
 * Only admin or the registering office can do this.
 */
export async function linkUserToFarmer(
  requesterId: string,
  farmerId: number,
  userId: string,
): Promise<void> {
  const farmer = await getFarmer(requesterId, farmerId);
  if (!farmer) throw new Error("NOT_FOUND");

  const roles = await getRoles(requesterId);
  const isAdmin = roles.includes("admin");
  const isOffice = roles.includes("office");

  if (!isAdmin && !isOffice) {
    throw new Error("FORBIDDEN");
  }

  if (isOffice && !isAdmin) {
    await requireDistrictScope(requesterId, farmer.districtId);
    // Office can only link if they registered this farmer
    if (farmer.registeredBy !== requesterId) {
      throw new Error("FORBIDDEN");
    }
  }

  // Check if user already has a farmer profile
  const existing = await db
    .select({ id: farmers.id })
    .from(farmers)
    .where(eq(farmers.userId, userId))
    .limit(1);

  if (existing.length > 0) {
    throw new Error("USER_ALREADY_LINKED");
  }

  // Check if farmer already has a different user linked
  if (farmer.userId && farmer.userId !== userId) {
    throw new Error("FARMER_ALREADY_LINKED");
  }

  await db.update(farmers).set({ userId }).where(eq(farmers.id, farmerId));

  // Grant farmer role to the user
  await db
    .insert(userRoles)
    .values({ userId, roles: "farmer"})
    .onConflictDoNothing();
}
