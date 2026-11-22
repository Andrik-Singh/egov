import { createApiResponse, handleApiError } from "@/lib/http";
import { cropsResultSchema, getCrops } from "@/server/services/references";

export async function GET() {
  try {
    const raw = await getCrops();
    const parsed = cropsResultSchema.parse(raw);

    return createApiResponse(parsed);
  } catch (error) {
    return handleApiError(error);
  }
}
