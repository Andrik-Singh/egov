import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { farmers, staffProfiles, user } from "@/lib/db/schema";
import { getSession, requireAuthAndRoles } from "@/lib/auth/session";
import { profileUpdateSchema } from "@/server/validators";
import { createApiResponse, handleApiError } from "@/server/actions/http";
import { z } from "zod";

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user) {
      return handleApiError(new Error("UNAUTHORIZED"));
    }

    const userId = session.user.id;

    // Get user info
    const userData = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        phoneNumber: user.phoneNumber,
        phoneNumberVerified: user.phoneNumberVerified,
      })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);

    if (userData.length === 0) {
      return handleApiError(new Error("NOT_FOUND"));
    }

    // Check for farmer profile
    const farmerData = await db
      .select({
        farmerId: farmers.id,
        fullName: farmers.fullName,
        phone: farmers.phone,
        districtId: farmers.districtId,
        municipalityId: farmers.municipalityId,
        wardNo: farmers.wardNo,
        language: farmers.language,
        smsOptIn: farmers.smsOptIn,
        status: farmers.status,
      })
      .from(farmers)
      .where(eq(farmers.userId, userId))
      .limit(1);

    // Check for staff profile
    const staffData = await db
      .select({
        officeId: staffProfiles.officeId,
        districtId: staffProfiles.districtId,
      })
      .from(staffProfiles)
      .where(eq(staffProfiles.userId, userId))
      .limit(1);

    return createApiResponse({
      user: userData[0],
      farmer: farmerData[0] || null,
      staff: staffData[0] || null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return handleApiError(new Error("UNAUTHORIZED"));
    }
    const sessionUser = session.user;
    const body = await request.json();

    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const data = parsed.data;
    const userId = sessionUser.id;

    // Update user table if name or phone provided
    if (data.name || data.phone) {
      const updateData: Record<string, unknown> = {};
      if (data.name) updateData.name = data.name;
      if (data.phone) updateData.phoneNumber = data.phone;
      await db.update(user).set(updateData).where(eq(user.id, userId));
    }

    // Update farmer profile if exists
    const farmer = await db
      .select({ id: farmers.id })
      .from(farmers)
      .where(eq(farmers.userId, userId))
      .limit(1);

    if (farmer.length > 0) {
      const farmerUpdate: Record<string, unknown> = {};
      if (data.districtId !== undefined)
        farmerUpdate.districtId = data.districtId;
      if (data.municipalityId !== undefined)
        farmerUpdate.municipalityId = data.municipalityId;
      if (data.wardNo !== undefined) farmerUpdate.wardNo = data.wardNo;
      if (data.language !== undefined) farmerUpdate.language = data.language;
      if (data.smsOptIn !== undefined) farmerUpdate.smsOptIn = data.smsOptIn;

      if (Object.keys(farmerUpdate).length > 0) {
        await db
          .update(farmers)
          .set(farmerUpdate)
          .where(eq(farmers.id, farmer[0].id));
      }
    }

    // Update staff profile if exists (districtId only for admin)
    const staff = await db
      .select({ id: staffProfiles.userId })
      .from(staffProfiles)
      .where(eq(staffProfiles.userId, userId))
      .limit(1);

    if (staff.length > 0 && data.districtId !== undefined) {
      // Only admin can change staff district
      const { getRoles } = await import("@/lib/auth/session");
      const roles = await getRoles(userId);
      if (roles.includes("admin")) {
        await db
          .update(staffProfiles)
          .set({ districtId: data.districtId })
          .where(eq(staffProfiles.userId, userId));
      }
    }

    return createApiResponse({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
