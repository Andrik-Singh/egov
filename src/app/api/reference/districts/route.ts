
import { createApiResponse, handleApiError } from "@/lib/http";
import { districtsResultSchema, getDistricts } from "@/server/services/references";

export async function GET() {
  try {
    const raw = await getDistricts();
    const parsed = districtsResultSchema.parse(raw);

    return createApiResponse(parsed);
  } catch (error) {
    return handleApiError(error);
  }
}
