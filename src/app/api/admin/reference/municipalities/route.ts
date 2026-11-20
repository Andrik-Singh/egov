import { createApiResponse, handleApiError } from "@/lib/http";
import { requireAuth } from "@/lib/session";
import { createMunicipality } from "@/server/services/admin";
import { municipalityCreateSchema } from "@/server/validators";

export async function POST(request: Request) {
  try {
    const { user } = await requireAuth("admin");
    const body = await request.json();

    const parsed = municipalityCreateSchema.safeParse(body);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const result = await createMunicipality({
      ...parsed.data,
      requesterId: user.id,
    });
    return createApiResponse(result, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
