"use server";

import { revalidatePath } from "next/cache";
import { getSession, requireAuthAndRoles, getRoles } from "@/lib/session";
import {
  createStaff,
  listStaff,
  updateStaff,
  deactivateStaff,
  reactivateStaff,
  resetStaffPassword,
  createDistrict,
} from "@/server/services/admin";
import {
  staffCreateSchema,
  staffUpdateSchema,
  staffPasswordResetSchema,
  districtCreateSchema,
  staffFiltersSchema,
} from "@/server/validators";
import { createApiResponse, handleApiError } from "@/lib/http";

async function requireAdmin() {
  const session = await getSession();
  if (!session?.user) throw new Error("UNAUTHORIZED");
  const roles = await getRoles(session.user.id);
  if (!roles.includes("admin")) throw new Error("FORBIDDEN");
  return session.user;
}

export async function listStaffAction(formData: FormData) {
  const session = await getSession();
  if (!session?.user) {
    throw new Error("UNAUTHORIZED");
  }

  const raw = Object.fromEntries(formData.entries());
  const parsed = staffFiltersSchema.safeParse({
    search: raw.search || undefined,
    role: raw.role || undefined,
    districtId: raw.districtId ? Number(raw.districtId) : undefined,
    officeId: raw.officeId ? Number(raw.officeId) : undefined,
    banned:
      raw.banned === "true" ? true : raw.banned === "false" ? false : undefined,
    page: raw.page ? Number(raw.page) : undefined,
    pageSize: raw.pageSize ? Number(raw.pageSize) : undefined,
  });

  if (!parsed.success) {
    throw new Error("VALIDATION_ERROR");
  }

  const result = await listStaff(session.user.id, parsed.data);
  return result;
}

export async function createStaffAction(formData: FormData) {
  try {
    const user = await requireAdmin();
    const raw = Object.fromEntries(formData.entries());
    const parsed = staffCreateSchema.safeParse({
      email: raw.email,
      name: raw.name,
      password: raw.password,
      role: raw.role,
      districtId: raw.districtId ? Number(raw.districtId) : undefined,
      officeId: raw.officeId ? Number(raw.officeId) : undefined,
      designation: raw.designation || undefined,
    });

    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const result = await createStaff(parsed.data);

    revalidatePath("/admin/users");
    return createApiResponse(result, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

/** Server action to update a staff user. */
export async function updateStaffAction(userId: string, formData: FormData) {
  try {
    const user = await requireAdmin();
    const raw = Object.fromEntries(formData.entries());
    const parsed = staffUpdateSchema.safeParse({
      role: raw.role || undefined,
      districtId: raw.districtId
        ? Number(raw.districtId)
        : raw.districtId === ""
          ? null
          : undefined,
      officeId: raw.officeId
        ? Number(raw.officeId)
        : raw.officeId === ""
          ? null
          : undefined,
      designation: raw.designation || raw.designation === "" ? null : undefined,
    });

    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    await updateStaff({
      requesterId: user.id,
      userId,
      ...parsed.data,
    });

    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${userId}`);
    return createApiResponse({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}

/** Server action to deactivate (ban) a staff user. */
export async function deactivateStaffAction(userId: string) {
  try {
    const user = await requireAdmin();
    await deactivateStaff(user.id, userId);
    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${userId}`);
    return createApiResponse({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}

/** Server action to reactivate (unban) a staff user. */
export async function reactivateStaffAction(userId: string) {
  try {
    const user = await requireAdmin();
    await reactivateStaff(user.id, userId);
    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${userId}`);
    return createApiResponse({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}

/** Server action to reset staff password. */
export async function resetStaffPasswordAction(
  userId: string,
  formData: FormData,
) {
  try {
    const user = await requireAdmin();
    const raw = Object.fromEntries(formData.entries());
    const parsed = staffPasswordResetSchema.safeParse({
      newPassword: raw.newPassword,
    });

    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    await resetStaffPassword(user.id, userId, parsed.data.newPassword);
    revalidatePath(`/admin/users/${userId}`);
    return createApiResponse({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}

/** Reference data server actions. */

export async function createDistrictAction(formData: FormData) {
  try {
    const user = await requireAdmin();
    const raw = Object.fromEntries(formData.entries());
    const parsed = districtCreateSchema.safeParse({
      nameEn: raw.nameEn,
      nameNe: raw.nameNe || undefined,
      province: raw.province,
    });

    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const result = await createDistrict({
      ...parsed.data,
      requesterId: user.id,
    });
    revalidatePath("/admin/reference");
    return createApiResponse(result, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}



/** Server action to change password. */
export async function changePasswordAction(formData: FormData) {
  try {
    const user = await requireAdmin();
    const raw = Object.fromEntries(formData.entries());
    // ...password change logic
  } catch (error) {
    return handleApiError(error);
  }
}
