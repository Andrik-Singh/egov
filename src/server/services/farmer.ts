import { and, asc, count, eq, ilike, isNull, or, SQL, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  farmers,
  staffProfiles,
  userRoles,
  districts,
  municipalities,
  agriOffices,
} from "@/lib/db/schema/business-schema";
import { user } from "@/lib/db/schema/auth-schema";
import { requireDistrictScope, getRoles, getYourRoles, getSession } from "@/lib/auth/session";
import type { AppRole } from "@/lib/permissions";
import { StaffFilterSchema, staffFiltersSchema } from "../validators";
import { PaginatedStaff, StaffFilters } from "./admin";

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

  if (
    isOffice &&
    !isAdmin &&
    data.districtId &&
    data.districtId !== farmer.districtId
  ) {
    throw new Error("FORBIDDEN_DISTRICT");
  }

  if (isOffice && !isAdmin) {
    await requireDistrictScope(requesterId, farmer.districtId);
  }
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

  await db
    .insert(userRoles)
    .values({ userId, roles: "farmer" })
    .onConflictDoNothing();
}

const rolesOf = sql<AppRole[]>`coalesce((
  select array_agg(${userRoles.roles}::text)
  from ${userRoles}
  where ${userRoles.userId} = ${user.id}
), '{}')`;
const hasRole = (role: AppRole) => sql`exists (
  select 1 from ${userRoles}
  where ${userRoles.userId} = ${user.id} and ${userRoles.roles} = ${role}
)`;

export async function listFarmers(
  filters: StaffFilters = {},
): Promise<PaginatedStaff> {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHORIZED");

  const [role] = await getRoles(session.user.id);
  const admin = role === "admin";

  let scope: SQL | undefined;

  if (!admin) {
    if (role !== "office" && role !== "scientist") {
      throw new Error("FORBIDDEN");
    }

    const [profile] = await db
      .select({
        officeId: staffProfiles.officeId,
        districtId: staffProfiles.districtId,
      })
      .from(staffProfiles)
      .where(eq(staffProfiles.userId, session.user.id))
      .limit(1);

    if (!profile) throw new Error("FORBIDDEN");

    if (role === "office") {
      if (profile.officeId === null) throw new Error("FORBIDDEN");

      scope = eq(staffProfiles.officeId, profile.officeId);
    } else {
      if (profile.districtId === null) throw new Error("FORBIDDEN");

      scope = eq(staffProfiles.districtId, profile.districtId);
    }
  }

  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 20;
  const pattern = filters.search?.trim()
    ? `%${filters.search.trim()}%`
    : null;

  const where = and(
    scope,
    hasRole("farmer"),

    pattern
      ? or(ilike(user.name, pattern), ilike(user.email, pattern))
      : undefined,

    filters.districtId !== undefined
      ? eq(staffProfiles.districtId, filters.districtId)
      : undefined,

    filters.officeId !== undefined
      ? eq(staffProfiles.officeId, filters.officeId)
      : undefined,

    filters.banned
      ? eq(user.banned, true)
      : or(eq(user.banned, false), isNull(user.banned)),
  );

  const [data, [{ total }]] = await Promise.all([
    db
      .select({
        userId: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        phoneNumber: user.phoneNumber,
        phoneNumberVerified: user.phoneNumberVerified,
        createdAt: user.createdAt,
        roles: rolesOf,
        officeId: staffProfiles.officeId,
        officeName: agriOffices.name,
        districtId: staffProfiles.districtId,
        districtNameEn: districts.nameEn,
        districtNameNe: districts.nameNe,
      })
      .from(user)
      .leftJoin(farmers, eq(farmers.userId, user.id))
      .leftJoin(agriOffices, eq(staffProfiles.officeId, agriOffices.id))
      .leftJoin(districts, eq(staffProfiles.districtId, districts.id))
      .where(where)
      .orderBy(asc(user.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),

    db
      .select({ total: count() })
      .from(user)
      .leftJoin(staffProfiles, eq(staffProfiles.userId, user.id))
      .where(where),
  ]);

  return {
    data,
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}
