import { createApiResponse, handleApiError } from "@/server/actions/http";
import {
  getDistricts,
} from "@/server/services/references";
import { districtsResultSchema } from "@/server/validators/get/references";

export async function GET() {
  try {
    const raw = await getDistricts();
    const parsed = districtsResultSchema.parse(raw);

    return createApiResponse(parsed);
  } catch (error) {
    return handleApiError(error);
  }
}
