import { z } from "zod";
import { createApiResponse, handleApiError } from "@/lib/http";
import { agriOfficesResultSchema, getAgriOffices } from "@/server/services/references";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  districtId: z.coerce.number().int().positive().optional(),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = querySchema.safeParse(Object.fromEntries(searchParams));

    if (!query.success) {
      return handleApiError(query.error);
    }

    const raw = await getAgriOffices(query.data.districtId);
    const parsed = agriOfficesResultSchema.parse(raw);

    return createApiResponse(parsed);
  } catch (error) {
    return handleApiError(error);
  }
}
