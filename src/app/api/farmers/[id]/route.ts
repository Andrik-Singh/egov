import { db } from "@/lib/db";
import { getFarmer, updateFarmer } from "@/server/services/farmer";
import { profileUpdateSchema } from "@/server/validators";
import { getSession } from "@/lib/auth/session";
import { createApiResponse, handleApiError } from "@/server/actions/http";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return handleApiError(new Error("UNAUTHORIZED"));
    }

    const { id } = await params;
    const farmerId = Number(id);

    if (isNaN(farmerId)) {
      return handleApiError(new Error("INVALID_ID"));
    }

    const farmer = await getFarmer(session.user.id, farmerId);
    if (!farmer) {
      return handleApiError(new Error("NOT_FOUND"));
    }

    return createApiResponse(farmer);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return handleApiError(new Error("UNAUTHORIZED"));
    }

    const { id } = await params;
    const farmerId = Number(id);

    if (isNaN(farmerId)) {
      return handleApiError(new Error("INVALID_ID"));
    }

    const body = await request.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    await updateFarmer(session.user.id, farmerId, parsed.data);
    return createApiResponse({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
