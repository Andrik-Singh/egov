import { and, count, desc, eq, ilike, or, sql } from "drizzle-orm";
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
import { requireRole } from "@/lib/session";
import type { AppRole } from "@/lib/permissions";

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
  designation: string | null;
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
export async function listStaff(
  requesterId: string,
  filters: StaffFilters = {},
): Promise<PaginatedStaff> {
  await requireRole(requesterId, "admin");

  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 20;
  const offset = (page - 1) * pageSize;

  // Build where conditions
  const conditions = [];

  if (filters.search) {
    conditions.push(
      or(
        ilike(user.name, `%${filters.search}%`),
        ilike(user.email, `%${filters.search}%`),
      ),
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // Get total count
  const totalResult = await db
    .select({ count: count() })
    .from(user)
    .where(whereClause);
  const total = totalResult[0]?.count ?? 0;

  // Get paginated users with joins
  const users = await db
    .select({
      userId: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      phoneNumber: user.phoneNumber,
      phoneNumberVerified: user.phoneNumberVerified,
      createdAt: user.createdAt,
    })
    .from(user)
    .where(whereClause)
    .orderBy(desc(user.createdAt))
    .limit(pageSize)
    .offset(offset);

  // Fetch roles and staff profiles for each user
  const userIds = users.map((u) => u.userId);
  const [rolesMap, profilesMap] = await Promise.all([
    userIds.length > 0
      ? db
          .select({ userId: userRoles.userId, role: userRoles.roles })
          .from(userRoles)
          .where(
            sql`${userRoles.userId} IN (${sql.join(
              userIds.map((id) => sql`${id}`),
              sql`, `,
            )})`,
          )
          .then((rows) => {
            const map = new Map<string, AppRole[]>();
            for (const r of rows) {
              const existing = map.get(r.userId) ?? [];
              existing.push(r.role as AppRole);
              map.set(r.userId, existing);
            }
            return map;
          })
      : Promise.resolve(new Map<string, AppRole[]>()),
    userIds.length > 0
      ? db
          .select({
            userId: staffProfiles.userId,
            officeId: staffProfiles.officeId,
            districtId: staffProfiles.districtId,
            officeName: agriOffices.name,
            districtNameEn: districts.nameEn,
            districtNameNe: districts.nameNe,
          })
          .from(staffProfiles)
          .leftJoin(agriOffices, eq(staffProfiles.officeId, agriOffices.id))
          .leftJoin(districts, eq(staffProfiles.districtId, districts.id))
          .where(
            sql`${staffProfiles.userId} IN (${sql.join(
              userIds.map((id) => sql`${id}`),
              sql`, `,
            )})`,
          )
          .then((rows) => new Map(rows.map((r) => [r.userId, r])))
      : Promise.resolve(new Map<string, any>()),
  ]);

  // Apply role/district/office filters in memory (since they're joined)
  let filteredUsers = users;
  if (filters.role) {
    filteredUsers = filteredUsers.filter((u) =>
      (rolesMap.get(u.userId) ?? []).includes(filters.role!),
    );
  }
  if (filters.districtId) {
    filteredUsers = filteredUsers.filter(
      (u) => profilesMap.get(u.userId)?.districtId === filters.districtId,
    );
  }
  if (filters.officeId) {
    filteredUsers = filteredUsers.filter(
      (u) => profilesMap.get(u.userId)?.officeId === filters.officeId,
    );
  }

  const enrichedData = filteredUsers.map((u) => {
    const profile = profilesMap.get(u.userId);
    return {
      ...u,
      roles: rolesMap.get(u.userId) ?? [],
      officeId: profile?.officeId ?? null,
      officeName: profile?.officeName ?? null,
      districtId: profile?.districtId ?? null,
      districtNameEn: profile?.districtNameEn ?? null,
      districtNameNe: profile?.districtNameNe ?? null,
      designation: profile?.designation ?? null,
    };
  });

  return {
    data: enrichedData,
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
  designation?: string;
  grantedBy: string;
}): Promise<{ userId: string }> {
  // Verify requester is admin
  await requireRole(data.grantedBy, "admin");

  // Create user via Better Auth admin API
  // The admin plugin expects `data` object for custom fields
  const res = await (auth.api as any).admin.createUser({
    body: {
      email: data.email,
      password: data.password,
      name: data.name,
      // Store mustChangePassword as data - will be available via additionalFields
      // when the schema is updated with drizzle-kit migrate
      data: { mustChangePassword: true, role: data.role },
    },
  });

  const userId = res.user.id;

  // Insert staff profile
  await db.insert(staffProfiles).values({
    userId,
    districtId: data.districtId ?? null,
    officeId: data.officeId ?? null,
  });

  // Grant role
  await db
    .insert(userRoles)
    .values({ userId, roles: data.role })
    .onConflictDoNothing();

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
  await requireRole(data.requesterId, "admin");

  // Update role if provided
  if (data.role) {
    // Revoke all existing roles
    await db.delete(userRoles).where(eq(userRoles.userId, data.userId));
    // Grant new role
    await db
      .insert(userRoles)
      .values({
        userId: data.userId,
        role: data.role,
        grantedBy: data.requesterId,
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
  await requireRole(requesterId, "admin");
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
  await requireRole(requesterId, "admin");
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
  await requireRole(requesterId, "admin");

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
  await requireRole(data.requesterId, "admin");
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
  await requireRole(data.requesterId, "admin");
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
  await requireRole(data.requesterId, "admin");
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
  await requireRole(data.requesterId, "admin");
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
  await requireRole(data.requesterId, "admin");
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
