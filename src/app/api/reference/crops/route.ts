import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { crops } from "@/lib/db/schema/business-schema";
import { createApiResponse, handleApiError } from "@/lib/http";

export async function GET() {
  try {
    const data = await db
      .select({
        id: crops.id,
        nameEn: crops.nameEn,
        nameNe: crops.nameNe,
        isActive: crops.isActive,
      })
      .from(crops)
      .where(eq(crops.isActive, true))
      .orderBy(crops.nameEn);

    return createApiResponse(data);
  } catch (error) {
    return handleApiError(error);
  }
}
