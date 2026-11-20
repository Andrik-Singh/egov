import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { districts } from "@/lib/db/schema/business-schema";
import { createApiResponse, handleApiError } from "@/lib/http";

export async function GET() {
  try {
    const data = await db
      .select({
        id: districts.id,
        nameEn: districts.nameEn,
        nameNe: districts.nameNe,
        province: districts.province,
      })
      .from(districts)
      .orderBy(districts.nameEn);

    return createApiResponse(data);
  } catch (error) {
    return handleApiError(error);
  }
}
