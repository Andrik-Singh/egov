import { z } from "zod";
import { createApiResponse, handleApiError } from "@/server/actions/http";
import { getMunicipalityByDistrict } from "@/server/services/references";
import { createMunicipalityAction } from "@/server/actions/references";
import { municipalitiesResultSchema } from "@/server/validators/get/references";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  districtId: z.coerce.number().int().positive(),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = querySchema.safeParse(Object.fromEntries(searchParams));

    if (!query.success) {
      return handleApiError(query.error);
    }

    const raw = await getMunicipalityByDistrict(query.data.districtId);
    const parsed = municipalitiesResultSchema.parse(raw);

    return createApiResponse(parsed);
  } catch (error) {
    return handleApiError(error);
  }
}
export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const value = await createMunicipalityAction(raw);
    return value;
  } catch (e) {
    return handleApiError(e);
  }
}
