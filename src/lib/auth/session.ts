import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "./auth";
import { db } from "../db";
import { staffProfiles, userRoles } from "../db/schema/business-schema";
import { redirect } from "next/navigation";

export type AppRole =
  | "farmer"
  | "office"
  | "lab"
  | "scientist"
  | "admin";

export const getSession = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  return session;
});

export const getYourRoles = cache(async () => {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  return await getRoles(session.user.id);
});

export const getRoles = cache(async (userId: string): Promise<AppRole[]> => {
  const rows = await db
    .select({ role: userRoles.roles })
    .from(userRoles)
    .where(eq(userRoles.userId, userId));
  return rows.map((r) => r.role as AppRole);
});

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

export async function getYourDistrict() {
  const session = await getSession()
  if (!session) throw new Error("UNAUTHORIZED")
  return getDistrictScope(session.user.id)
}

export async function requireDistrictScope(
  userId: string,
  targetDistrictId: number,
): Promise<void> {
  const roles = await getRoles(userId);
  if (!roles.includes("office")) return;

  const scope = await getDistrictScope(userId);
  if (scope === null || scope !== targetDistrictId) {
    throw new Error("FORBIDDEN_DISTRICT");
  }
}

export async function requireRole(
  checkRole: AppRole,
): Promise<{ user: { id: string }; roles: AppRole[] }> {
  const session = await getSession();
  if (!session?.user) {
    redirect("/login");
  }
  const roles = await getRoles(session.user.id);
  if (!roles.includes(checkRole)) redirect("/forbidden");
  return { user: session.user, roles };
}

export async function requireAdmin(): Promise<void> {
  await requireRole("admin");
}

export async function authorizeRoles(
  checkRole: AppRole,
): Promise<
  | { authorized: true; user: { id: string }; roles: AppRole[] }
  | { authorized: false; status: 401 | 403 }
> {
  const session = await getSession();

  if (!session?.user) {
    return { authorized: false, status: 401 };
  }

  const roles = await getRoles(session.user.id);

  if (!roles.includes(checkRole)) {
    return { authorized: false, status: 403 };
  }

  return {
    authorized: true,
    user: session.user,
    roles,
  };
}
export function pathForRoles(roles: AppRole[]): string {
  if (roles.includes("admin")) return "/admin";
  if (roles.includes("scientist")) return "/scientist";
  if (roles.includes("lab")) return "/lab";
  if (roles.includes("office")) return "/office";
  if (roles.includes("farmer")) return "/farmer";
  return "/";
}

export async function getRedirectPath(): Promise<string> {
  return pathForRoles(await getYourRoles());
}
