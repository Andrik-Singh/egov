import { createApiResponse, handleApiError } from "@/server/actions/http";
import { createCropAction } from "@/server/actions/references";
import { getCrops } from "@/server/services/references";
import { cropsResultSchema } from "@/server/validators/get/references";

export async function GET() {
  try {
    const raw = await getCrops();
    const parsed = cropsResultSchema.parse(raw);

    return createApiResponse(parsed);
  } catch (error) {
    return handleApiError(error);
  }
}
export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const value = await createCropAction(raw);
    return value;
  } catch (e) {
    return handleApiError(e);
  }
}
