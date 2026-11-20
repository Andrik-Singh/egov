import { createApiResponse, handleApiError } from "@/lib/http";
import { requireAuth } from "@/lib/session";
import { districtCreateSchema } from "@/server/validators";
import { createDistrict } from "@/server/services/admin";

export async function POST(request: Request) {
  try {
    const { user } = await requireAuth("admin");
    const body = await request.json();

    const parsed = districtCreateSchema.safeParse(body);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const result = await createDistrict({
      ...parsed.data,
      requesterId: user.id,
    });
    return createApiResponse(result, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
