import { db } from "@/lib/db";
import { linkUserToFarmer } from "@/server/services/farmer";
import { getSession, getRoles } from "@/lib/auth/session";
import { createApiResponse, handleApiError } from "@/server/actions/http";
import { z } from "zod";

const bodySchema = z.object({
  userId: z.string().min(1),
});

async function requireOfficeOrAdmin() {
  const session = await getSession();
  if (!session?.user) throw new Error("UNAUTHORIZED");
  const roles = await getRoles(session.user.id);
  if (!roles.includes("office") && !roles.includes("admin"))
    throw new Error("FORBIDDEN");
  return session.user;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireOfficeOrAdmin();
    const { id } = await params;
    const farmerId = Number(id);

    if (isNaN(farmerId)) {
      return handleApiError(new Error("INVALID_ID"));
    }

    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    await linkUserToFarmer(user.id, farmerId, parsed.data.userId);
    return createApiResponse({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
