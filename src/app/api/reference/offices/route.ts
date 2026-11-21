import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  agriOffices,
  districts,
  municipalities,
} from "@/lib/db/schema/business-schema";
import { createApiResponse, handleApiError } from "@/lib/http";
import { z } from "zod";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  districtId: z.coerce.number().int().positive().optional(),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse(Object.fromEntries(searchParams));

    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const conditions = [eq(agriOffices.isActive, true)];
    if (parsed.data.districtId) {
      conditions.push(eq(agriOffices.districtId, parsed.data.districtId));
    }

    const data = await db
      .select({
        id: agriOffices.id,
        name: agriOffices.name,
        level: agriOffices.level,
        districtId: agriOffices.districtId,
        districtNameEn: districts.nameEn,
        districtNameNe: districts.nameNe,
        municipalityId: agriOffices.municipalityId,
        municipalityNameEn: municipalities.nameEn,
        municipalityNameNe: municipalities.nameNe,
        phone: agriOffices.phone,
        whatsappNo: agriOffices.whatsappNo,
        email: agriOffices.email,
        address: agriOffices.address,
      })
      .from(agriOffices)
      .leftJoin(districts, eq(agriOffices.districtId, districts.id))
      .leftJoin(
        municipalities,
        eq(agriOffices.municipalityId, municipalities.id),
      )
      .where(and(...conditions))
      .orderBy(agriOffices.name);

    return createApiResponse(data);
  } catch (error) {
    return handleApiError(error);
  }
}
