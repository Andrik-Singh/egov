"use server";

import { getSession, requireAuthAndRoles, getRoles } from "@/lib/session";
import {
  registerFarmer,
  listFarmers,
  getFarmer,
  updateFarmer,
  linkUserToFarmer,
} from "@/server/services/farmer";
import {
  farmerRegistrationSchema,
  profileUpdateSchema,
} from "@/server/validators";
import { revalidatePath } from "next/cache";

/** Register a farmer (office-assisted). */
export async function registerFarmerAction(formData: FormData) {
  const session = await getSession();
  if (!session?.user) throw new Error("UNAUTHORIZED");
  const roles = await getRoles(session.user.id);
  if (!roles.includes("office") && !roles.includes("admin"))
    throw new Error("FORBIDDEN");
  const user = session.user;

  const rawData = {
    fullName: formData.get("fullName") as string,
    phone: formData.get("phone") as string,
    districtId: Number(formData.get("districtId")),
    municipalityId: formData.get("municipalityId")
      ? Number(formData.get("municipalityId"))
      : undefined,
    wardNo: formData.get("wardNo") ? Number(formData.get("wardNo")) : undefined,
    language: formData.get("language") as "ne" | "en" | undefined,
    smsOptIn: formData.get("smsOptIn") === "true",
  };

  const parsed = farmerRegistrationSchema.safeParse(rawData);
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  try {
    const result = await registerFarmer({
      ...parsed.data,
      registeredBy: user.id,
    });
    revalidatePath("/farmers");
    return { success: true, farmerId: result.farmerId };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "PHONE_EXISTS") {
        return {
          error: { phone: ["This phone number is already registered"] },
        };
      }
      if (error.message === "FORBIDDEN_DISTRICT") {
        return {
          error: { _form: ["You can only register farmers in your district"] },
        };
      }
      if (error.message === "FORBIDDEN") {
        return { error: { _form: ["Only office staff can register farmers"] } };
      }
    }
    return { error: { _form: ["Failed to register farmer"] } };
  }
}

/** List farmers with filters. */
export async function listFarmersAction(
  filters: {
    search?: string;
    districtId?: number;
    municipalityId?: number;
    status?: "active" | "inactive";
    hasLogin?: boolean;
    page?: number;
    pageSize?: number;
  } = {},
) {
  const session = await getSession();
  if (!session?.user) {
    throw new Error("UNAUTHORIZED");
  }

  return listFarmers(session.user.id, filters);
}

/** Get a single farmer. */
export async function getFarmerAction(farmerId: number) {
  const session = await getSession();
  if (!session?.user) {
    throw new Error("UNAUTHORIZED");
  }

  return getFarmer(session.user.id, farmerId);
}

/** Update farmer profile. */
export async function updateFarmerAction(farmerId: number, formData: FormData) {
  const session = await getSession();
  if (!session?.user) {
    throw new Error("UNAUTHORIZED");
  }

  const rawData = {
    fullName: formData.get("fullName") as string | undefined,
    phone: formData.get("phone") as string | undefined,
    districtId: formData.get("districtId")
      ? Number(formData.get("districtId"))
      : undefined,
    municipalityId: formData.get("municipalityId")
      ? Number(formData.get("municipalityId"))
      : undefined,
    wardNo: formData.get("wardNo") ? Number(formData.get("wardNo")) : undefined,
    language: formData.get("language") as "ne" | "en" | undefined,
    smsOptIn:
      formData.get("smsOptIn") === "true"
        ? true
        : formData.get("smsOptIn") === "false"
          ? false
          : undefined,
    status: formData.get("status") as "active" | "inactive" | undefined,
  };

  // Remove undefined values
  const data = Object.fromEntries(
    Object.entries(rawData).filter(([, v]) => v !== undefined),
  );

  const parsed = profileUpdateSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  try {
    await updateFarmer(session.user.id, farmerId, parsed.data);
    revalidatePath("/farmers");
    revalidatePath(`/farmers/${farmerId}`);
    revalidatePath("/profile");
    return { success: true };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "PHONE_EXISTS") {
        return {
          error: { phone: ["This phone number is already registered"] },
        };
      }
      if (error.message === "FORBIDDEN_DISTRICT") {
        return {
          error: { _form: ["You can only update farmers in your district"] },
        };
      }
      if (error.message === "FORBIDDEN") {
        return { error: { _form: ["Not allowed to update this field"] } };
      }
      if (error.message === "NOT_FOUND") {
        return { error: { _form: ["Farmer not found"] } };
      }
    }
    return { error: { _form: ["Failed to update farmer"] } };
  }
}

/** Link a user account to a farmer. */
export async function linkUserToFarmerAction(farmerId: number, userId: string) {
  const session = await getSession();
  if (!session?.user) throw new Error("UNAUTHORIZED");
  const roles = await getRoles(session.user.id);
  if (!roles.includes("office") && !roles.includes("admin"))
    throw new Error("FORBIDDEN");
  const requester = session.user;

  try {
    await linkUserToFarmer(requester.id, farmerId, userId);
    revalidatePath("/farmers");
    revalidatePath(`/farmers/${farmerId}`);
    return { success: true };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "USER_ALREADY_LINKED") {
        return { error: { _form: ["This user already has a farmer profile"] } };
      }
      if (error.message === "FARMER_ALREADY_LINKED") {
        return {
          error: { _form: ["This farmer already has a login account"] },
        };
      }
      if (error.message === "FORBIDDEN") {
        return { error: { _form: ["Not allowed to link this farmer"] } };
      }
      if (error.message === "FORBIDDEN_DISTRICT") {
        return {
          error: { _form: ["You can only link farmers in your district"] },
        };
      }
      if (error.message === "NOT_FOUND") {
        return { error: { _form: ["Farmer not found"] } };
      }
    }
    return { error: { _form: ["Failed to link user"] } };
  }
}
