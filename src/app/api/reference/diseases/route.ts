import { createApiResponse, handleApiError } from "@/server/actions/http";
import { createCropAction, createDiseaseAction } from "@/server/actions/references";
import { getDisease } from "@/server/services/references";
import { cropsResultSchema, diseaseItemSchema } from "@/server/validators/get/references";

export async function GET() {
  try {
    const raw = await getDisease();
    const parsed = diseaseItemSchema.parse(raw);
    return createApiResponse(parsed);
  } catch (error) {
    return handleApiError(error);
  }
}
export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const value = await createDiseaseAction(raw);
    return value;
  } catch (e) {
    return handleApiError(e);
  }
}
