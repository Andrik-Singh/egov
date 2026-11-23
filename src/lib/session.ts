import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "./auth";
import { db } from "./db";
import { staffProfiles, userRoles } from "./db/schema/business-schema";
import { redirect } from "next/navigation";

export type AppRole =
  | "farmer"
  | "office"
  | "lab"
  | "scientist"
  | "info"
  | "admin";

/** Get the current session (cached per request). */
export const getSession = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  return session;
});

export const getYourRoles = cache(async () => {
  const session = await getSession()
  if (!session?.user) redirect("/login")
  return await getRoles(session.user.id)
})

/** Get the current user's roles (cached per request). */
export const getRoles = cache(async (userId: string): Promise<AppRole[]> => {
  const rows = await db
    .select({ role: userRoles.roles })
    .from(userRoles)
    .where(eq(userRoles.userId, userId));
  return rows.map((r) => r.role as AppRole);
});

/** Get the current user's district scope (for office staff). */
export const getDistrictScope = cache(
  async (userId: string): Promise<number | null> => {
    const profile = await db
      .select({ districtId: staffProfiles.districtId })
      .from(staffProfiles)
      .where(eq(staffProfiles.userId, userId))
      .limit(1);
    return profile[0]?.districtId ?? null;
  },
);

/** Require that the user is an office staff member acting within their district. */
export async function requireDistrictScope(
  userId: string,
  targetDistrictId: number,
): Promise<void> {
  const roles = await getRoles(userId);
  if (!roles.includes("office")) return; // Only office role is district-scoped

  const scope = await getDistrictScope(userId);
  if (scope === null || scope !== targetDistrictId) {
    throw new Error("FORBIDDEN_DISTRICT");
  }
}

/** Require authentication and verify role. Returns session user and roles. */
export async function requireAuthAndRoles(
  checkRole: AppRole,
): Promise<{ user: { id: string }; roles: AppRole[] }> {
  const session = await getSession();
  if (!session?.user) {
    redirect("/login")
  }
  const roles = await getRoles(session.user.id);
  if (!roles.includes(checkRole)) redirect('/forbidden')
  return { user: session.user, roles };
}

/** Require that the user is an admin. */
export async function requireAdmin(): Promise<void> {
  await requireAuthAndRoles('admin')
}

// Note: The mustChangePassword field and banned fields need to be added
// to the auth-schema.ts via Better Auth CLI after adding additionalFields
// configuration. This is done in auth.ts.
// Uncomment the following after running: npx better-auth generate

// /** Get whether the user must change their password on next login. */
// export async function getMustChangePassword(userId: string): Promise<boolean> {
//   const result = await db
//     .select({ mustChangePassword: user.mustChangePassword })
//     .from(user)
//     .where(eq(user.id, userId))
//     .limit(1);
//   return result[0]?.mustChangePassword ?? false;
// }

/** Get the post-login redirect path for a user's roles. */
export function getRedirectPath(roles: AppRole[]): string {
  if (roles.includes("admin")) return "/admin";
  if (roles.includes("scientist")) return "/scientist";
  if (roles.includes("lab")) return "/lab";
  if (roles.includes("office")) return "/office";
  if (roles.includes("farmer")) return "/my";
  return "/";
}
