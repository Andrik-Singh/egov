import { z } from "zod";
import { createApiResponse, handleApiError } from "@/server/actions/http";
import {
  searchAgriOffices,
} from "@/server/services/references";
import { agriOfficesResultSchema } from "@/server/validators/get/references";
import { createOfficeAction } from "@/server/actions/references";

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

    const raw = await searchAgriOffices({
      ...query.data
    });
    const parsed = agriOfficesResultSchema.parse(raw);

    return createApiResponse(parsed);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const value = await createOfficeAction(raw);
    return value;
  } catch (e) {
    return handleApiError(e);
  }
}
