import { createApiResponse, handleApiError } from "@/server/actions/http";
import { getSession, getRoles } from "@/lib/auth/session";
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

async function requireAdmin() {
  const session = await getSession();
  if (!session?.user) throw new Error("UNAUTHORIZED");
  const roles = await getRoles(session.user.id);
  if (!roles.includes("admin")) throw new Error("FORBIDDEN");
  return session.user;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAdmin();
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
    const user = await requireAdmin();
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
    const user = await requireAdmin();
    const { id } = await params;
    await reactivateStaff(user.id, id);
    return createApiResponse({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
