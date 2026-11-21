"use server";

import { getSession, requireAuthAndRoles, getRoles } from "@/lib/session";
import { completeFarmerProfile } from "@/server/services/auth";
import { revalidatePath } from "next/cache";

async function requireFarmer() {
  const session = await getSession();
  if (!session?.user) throw new Error("UNAUTHORIZED");
  const roles = await getRoles(session.user.id);
  if (!roles.includes("farmer")) throw new Error("FORBIDDEN");
  return session.user;
}

export async function completeFarmerProfileAction(data: {
  fullName: string;
  districtId: number;
  municipalityId?: number;
}) {
  const user = await requireFarmer();

  try {
    const result = await completeFarmerProfile(user.id, data);
    revalidatePath("/my");
    return { success: true, farmerId: result.farmerId };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "FARMER_ALREADY_LINKED") {
        return { error: { _form: ["Farmer profile already exists"] } };
      }
      if (error.message === "USER_PHONE_NOT_FOUND") {
        return { error: { _form: ["User phone number not found"] } };
      }
    }
    return { error: { _form: ["Failed to complete profile"] } };
  }
}
