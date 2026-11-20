import { db } from "@/lib/db";
import { linkUserToFarmer } from "@/server/services/farmer";
import { requireAuth } from "@/lib/session";
import { createApiResponse, handleApiError } from "@/lib/http";
import { z } from "zod";

const bodySchema = z.object({
  userId: z.string().min(1),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAuth("office", "admin");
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
