import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { municipalities } from "@/lib/db/schema/business-schema";
import { createApiResponse, handleApiError } from "@/lib/http";
import { z } from "zod";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  districtId: z.coerce.number().int().positive(),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse(Object.fromEntries(searchParams));

    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const data = await db
      .select({
        id: municipalities.id,
        districtId: municipalities.districtId,
        nameEn: municipalities.nameEn,
        nameNe: municipalities.nameNe,
        type: municipalities.type,
      })
      .from(municipalities)
      .where(eq(municipalities.districtId, parsed.data.districtId))
      .orderBy(municipalities.nameEn);

    return createApiResponse(data);
  } catch (error) {
    return handleApiError(error);
  }
}
