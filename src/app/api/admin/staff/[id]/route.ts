import { createApiResponse, handleApiError } from "@/lib/http";
import { requireAuth } from "@/lib/session";
import {
  staffPasswordResetSchema,
  staffUpdateSchema,
} from "@/server/validators";
import {
  deactivateStaff,
  reactivateStaff,
  resetStaffPassword,
  updateStaff,
} from "@/server/services/admin";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAuth("admin");
    const { id } = await params;
    const body = await request.json();

    const isPasswordReset = "newPassword" in body;
    if (isPasswordReset) {
      const parsed = staffPasswordResetSchema.safeParse(body);
      if (!parsed.success) {
        return handleApiError(parsed.error);
      }
      await resetStaffPassword(user.id, id, parsed.data.newPassword);
      return createApiResponse({ success: true });
    }

    const parsed = staffUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    await updateStaff({
      requesterId: user.id,
      userId: id,
      ...parsed.data,
    });

    return createApiResponse({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAuth("admin");
    const { id } = await params;
    await deactivateStaff(user.id, id);
    return createApiResponse({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAuth("admin");
    const { id } = await params;
    await reactivateStaff(user.id, id);
    return createApiResponse({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
