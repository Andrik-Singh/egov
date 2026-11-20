import { createApiResponse, handleApiError } from "@/lib/http";
import { requireAuth } from "@/lib/session";
import { createDisease } from "@/server/services/admin";
import { diseaseCreateSchema } from "@/server/validators";

export async function POST(request: Request) {
  try {
    const { user } = await requireAuth("admin");
    const body = await request.json();

    const parsed = diseaseCreateSchema.safeParse(body);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const result = await createDisease({
      ...parsed.data,
      requesterId: user.id,
    });
    return createApiResponse(result, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
