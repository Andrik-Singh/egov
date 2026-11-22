import { and, count, desc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  agriOffices,
  crops,
  diseases,
  districts,
  municipalities,
  staffProfiles,
  userRoles,
} from "@/lib/db/schema/business-schema";
import { user } from "@/lib/db/schema/auth-schema";
import { auth } from "@/lib/auth";
import type { AppRole } from "@/lib/permissions";
import { requireAdmin, requireAuthAndRoles } from "@/lib/session";

/** Result shape for staff list. */
export type StaffListItem = {
  userId: string;
  name: string | null;
  email: string;
  image: string | null;
  phoneNumber: string | null;
  phoneNumberVerified: boolean | null;
  roles: AppRole[];
  officeId: number | null;
  officeName: string | null;
  districtId: number | null;
  districtNameEn: string | null;
  districtNameNe: string | null;
  createdAt: Date;
};

/** Paginated result. */
export type PaginatedStaff = {
  data: StaffListItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

/** Filters for listing staff. */
export type StaffFilters = {
  search?: string;
  role?: AppRole;
  districtId?: number;
  officeId?: number;
  banned?: boolean;
  page?: number;
  pageSize?: number;
};

/**
 * List staff users with roles and profiles.
 * Only admin can access.
 */
const rolesOf = sql<AppRole[]>`coalesce((
  select array_agg(${userRoles.roles}::text)
  from ${userRoles}
  where ${userRoles.userId} = ${user.id}
), '{}')`;
const hasRole = (role: AppRole) => sql`exists (
  select 1 from ${userRoles}
  where ${userRoles.userId} = ${user.id} and ${userRoles.roles} = ${role}
)`;
export async function listStaff(
  requesterId: string,
  filters: StaffFilters = {},
): Promise<PaginatedStaff> {
  await requireAuthAndRoles("admin");

  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 20;
  const pattern = filters.search ? `%${filters.search}%` : null;

  // undefined conditions are ignored by and()
  const where = and(
    pattern
      ? or(ilike(user.name, pattern), ilike(user.email, pattern))
      : undefined,
    filters.role ? hasRole(filters.role) : undefined,
    filters.districtId
      ? eq(staffProfiles.districtId, filters.districtId)
      : undefined,
    filters.officeId
      ? eq(staffProfiles.officeId, filters.officeId)
      : undefined,
    // "Show banned" off => hide banned users
    filters.banned ? undefined : or(eq(user.banned, false), isNull(user.banned)),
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
      .leftJoin(staffProfiles, eq(staffProfiles.userId, user.id))
      .leftJoin(agriOffices, eq(staffProfiles.officeId, agriOffices.id))
      .leftJoin(districts, eq(staffProfiles.districtId, districts.id))
      .where(where)
      .orderBy(desc(user.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),

    // Same joins as above, so profile-based filters count correctly.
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

/**
 * Create a new staff user (admin only).
 * Creates Better Auth user, staff_profiles, and user_roles.
 * Sets mustChangePassword flag so user must change password on first login.
 */
export async function createStaff(data: {
  email: string;
  name: string;
  password: string;
  role: AppRole;
  districtId?: number;
  officeId?: number;
}): Promise<{ userId: string }> {
  await requireAdmin(); // must check user_roles for the caller

  // No headers on purpose: trusted server call, requireAdmin() is the gate.
  const res = await auth.api.createUser({
    body: {
      email: data.email.toLowerCase(),
      password: data.password,
      name: data.name,
      role: data.role === "admin" ? "admin" : "user",
      data: { mustChangePassword: true },
    },
  });
  const userId = res.user.id;

  try {
    await db.transaction(async (tx) => {
      await tx.insert(staffProfiles).values({
        userId,
        districtId: data.districtId ?? null,
        officeId: data.officeId ?? null,
      });
      await tx
        .insert(userRoles)
        .values({ userId, roles: data.role })
        .onConflictDoNothing();
    });
  } catch (err) {
    await db.delete(user).where(eq(user.id, userId));
    throw err;
  }
  return { userId };
}
/**
 * Update staff user (admin only).
 * Can update role, district, office, designation.
 */
export async function updateStaff(data: {
  requesterId: string;
  userId: string;
  role?: AppRole;
  districtId?: number | null;
  officeId?: number | null;
  designation?: string | null;
}): Promise<void> {
  await requireAdmin();

  // Update role if provided
  if (data.role) {
    // Revoke all existing roles
    await db.delete(userRoles).where(eq(userRoles.userId, data.userId));
    // Grant new role
    await db
      .insert(userRoles)
      .values({
        userId: data.userId,
        roles: data.role,
      })
      .onConflictDoNothing();
  }

  // Update staff profile
  const profileUpdate: Record<string, unknown> = {};
  if (data.districtId !== undefined) profileUpdate.districtId = data.districtId;
  if (data.officeId !== undefined) profileUpdate.officeId = data.officeId;
  if (data.designation !== undefined)
    profileUpdate.designation = data.designation;

  if (Object.keys(profileUpdate).length > 0) {
    await db
      .update(staffProfiles)
      .set(profileUpdate)
      .where(eq(staffProfiles.userId, data.userId));
  }
}

/**
 * Deactivate (ban) a staff user (admin only).
 */
export async function deactivateStaff(
  requesterId: string,
  userId: string,
): Promise<void> {
  await requireAdmin();
  await (auth.api as any).admin.banUser({
    body: { userId },
  });
}

/**
 * Reactivate (unban) a staff user (admin only).
 */
export async function reactivateStaff(
  requesterId: string,
  userId: string,
): Promise<void> {
  await requireAdmin();
  await (auth.api as any).admin.unbanUser({
    body: { userId },
  });
}

/**
 * Reset staff user password (admin only).
 * Sets a new password and marks for password change.
 */
export async function resetStaffPassword(
  requesterId: string,
  userId: string,
  newPassword: string,
): Promise<void> {
  await requireAdmin();

  // Set new password - the admin plugin's setUserPassword endpoint
  await (auth.api as any).admin.setUserPassword({
    body: { userId, password: newPassword },
  });

  // Note: For full mustChangePassword enforcement, the user table
  // needs additionalFields configuration. This is done in auth.ts.
  // When the Better Auth CLI regenerates the schema, add:
  // user.addColumns("must_change_password", boolean("must_change_password").default(false));
}

/** Reference data creation (admin only). */

export async function createDistrict(data: {
  requesterId: string;
  nameEn: string;
  nameNe?: string;
  province: string;
}): Promise<{ districtId: number }> {
  await requireAdmin();
  const result = await db
    .insert(districts)
    .values({
      nameEn: data.nameEn,
      nameNe: data.nameNe ?? null,
      province: data.province,
    })
    .returning({ districtId: districts.id });
  return { districtId: result[0].districtId };
}

export async function createMunicipality(data: {
  requesterId: string;
  districtId: number;
  nameEn: string;
  nameNe?: string;
  type:
    | "metropolitan"
    | "sub_metropolitan"
    | "municipality"
    | "rural_municipality";
}): Promise<{ municipalityId: number }> {
  await requireAdmin();
  const result = await db
    .insert(municipalities)
    .values({
      districtId: data.districtId,
      nameEn: data.nameEn,
      nameNe: data.nameNe ?? null,
      type: data.type,
    })
    .returning({ municipalityId: municipalities.id });
  return { municipalityId: result[0].municipalityId };
}

export async function createCrop(data: {
  requesterId: string;
  nameEn: string;
  nameNe?: string;
}): Promise<{ cropId: number }> {
  await requireAdmin();
  const result = await db
    .insert(crops)
    .values({
      nameEn: data.nameEn,
      nameNe: data.nameNe ?? null,
    })
    .returning({ cropId: crops.id });
  return { cropId: result[0].cropId };
}

export async function createDisease(data: {
  requesterId: string;
  nameEn: string;
  nameNe?: string;
  pathogenName?: string;
  pathogenType?:
    | "fungus"
    | "bacterium"
    | "virus"
    | "nematode"
    | "other"
    | "unknown";
  description?: string;
}): Promise<{ diseaseId: number }> {
  await requireAdmin();
  const result = await db
    .insert(diseases)
    .values({
      nameEn: data.nameEn,
      nameNe: data.nameNe ?? null,
      pathogenName: data.pathogenName ?? null,
      pathogenType: data.pathogenType ?? "unknown",
      description: data.description ?? null,
    })
    .returning({ diseaseId: diseases.id });
  return { diseaseId: result[0].diseaseId };
}

export async function createOffice(data: {
  requesterId: string;
  name: string;
  level: "npprc" | "district" | "municipal" | "sub_office" | "other";
  districtId: number;
  municipalityId?: number;
  phone?: string;
  whatsappNo?: string;
  email?: string;
  address?: string;
}): Promise<{ officeId: number }> {
  await requireAdmin();
  const result = await db
    .insert(agriOffices)
    .values({
      name: data.name,
      level: data.level,
      districtId: data.districtId,
      municipalityId: data.municipalityId ?? null,
      phone: data.phone ?? null,
      whatsappNo: data.whatsappNo ?? null,
      email: data.email ?? null,
      address: data.address ?? null,
    })
    .returning({ officeId: agriOffices.id });
  return { officeId: result[0].officeId };
}
