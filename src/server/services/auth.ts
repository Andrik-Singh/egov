import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { farmers, userRoles, user } from "@/lib/db/schema";
import type { AppRole } from "@/lib/permissions";

/**
 * Auth-related service functions.
 * Business rules for user registration and role management.
 */

/** Create a farmer profile after phone verification (called from Better Auth callback). */
export async function linkFarmerOnVerification(
  phone: string,
  userId: string,
): Promise<void> {
  await db
    .update(farmers)
    .set({ userId })
    .where(and(eq(farmers.phone, phone), isNull(farmers.userId)));
}

/** Register a farmer without login (office-assisted). */
export async function registerFarmer(data: {
  fullName: string;
  phone: string;
  districtId: number;
  municipalityId?: number;
  wardNo?: number;
  language?: "ne" | "en";
  smsOptIn?: boolean;
  registeredBy: string;
}): Promise<{ farmerId: number }> {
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

/** Assign a role to a user (admin only). */
export async function assignRole(
  userId: string,
  role: AppRole,
): Promise<void> {
  await db
    .insert(userRoles)
    .values({
      userId,
      roles:role,
    })
    .onConflictDoNothing();
}

/** Revoke a role from a user (admin only). */
export async function revokeRole(userId: string, role: AppRole): Promise<void> {
  await db
    .delete(userRoles)
    .where(and(eq(userRoles.userId, userId), eq(userRoles.roles, role)));
}

/** Get all roles for a user. */
export async function getUserRoles(userId: string): Promise<AppRole[]> {
  const rows = await db
    .select({ role: userRoles.roles })
    .from(userRoles)
    .where(eq(userRoles.userId, userId));
  return rows.map((r) => r.role as AppRole);
}

/**
 * Create a farmer profile for a user who signed up via phone OTP
 * but had no pre-existing farmer record.
 * Called after phone verification when no farmer row was linked.
 */
export async function completeFarmerProfile(
  userId: string,
  data: {
    fullName: string;
    districtId: number;
    municipalityId?: number;
    wardNo?: number;
  },
): Promise<{ farmerId: number }> {
  // Check if user already has a farmer profile
  const existing = await db
    .select({ id: farmers.id })
    .from(farmers)
    .where(eq(farmers.userId, userId))
    .limit(1);

  if (existing.length > 0) {
    throw new Error("FARMER_ALREADY_LINKED");
  }

  // Get user's phone number from Better Auth user table
  const userData = await db
    .select({ phoneNumber: user.phoneNumber })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  if (userData.length === 0 || !userData[0].phoneNumber) {
    throw new Error("USER_PHONE_NOT_FOUND");
  }

  const phone = userData[0].phoneNumber;

  // Create farmer profile linked to this user
  const result = await db
    .insert(farmers)
    .values({
      fullName: data.fullName,
      phone,
      districtId: data.districtId,
      municipalityId: data.municipalityId,
      wardNo: data.wardNo,
      language: "ne",
      smsOptIn: true,
      userId,
      status: "active",
    })
    .returning({ farmerId: farmers.id });

  // Grant farmer role
  await db
    .insert(userRoles)
    .values({ userId, roles: "farmer", })
    .onConflictDoNothing();

  return { farmerId: result[0].farmerId };
}
