import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  agriOffices,
  crops,
  districts,
  municipalities,
} from "@/lib/db/schema/business-schema";

export const cropItemSchema = z.object({
  id: z.number(),
  nameEn: z.string(),
  nameNe: z.string().nullable(),
  isActive: z.boolean(),
});

export const districtItemSchema = z.object({
  id: z.number(),
  nameEn: z.string(),
  nameNe: z.string().nullable(),
  province: z.string().nullable(),
});

export const municipalityItemSchema = z.object({
  id: z.number(),
  districtId: z.number(),
  nameEn: z.string(),
  nameNe: z.string().nullable(),
  type: z.string().nullable(),
});

export const agriOfficeItemSchema = z.object({
  id: z.number(),
  name: z.string(),
  level: z.string().nullable(),
  districtId: z.number().nullable(),
  districtNameEn: z.string().nullable(),
  districtNameNe: z.string().nullable(),
  municipalityId: z.number().nullable(),
  municipalityNameEn: z.string().nullable(),
  municipalityNameNe: z.string().nullable(),
  phone: z.string().nullable(),
  whatsappNo: z.string().nullable(),
  email: z.string().nullable(),
  address: z.string().nullable(),
});

export const cropsResultSchema = z.array(cropItemSchema);
export const districtsResultSchema = z.array(districtItemSchema);
export const municipalitiesResultSchema = z.array(municipalityItemSchema);
export const agriOfficesResultSchema = z.array(agriOfficeItemSchema);

export type CropItem = z.infer<typeof cropItemSchema>;
export type DistrictItem = z.infer<typeof districtItemSchema>;
export type MunicipalityItem = z.infer<typeof municipalityItemSchema>;
export type AgriOfficeItem = z.infer<typeof agriOfficeItemSchema>;

export async function getCrops(): Promise<CropItem[]> {
  const rows = await db
    .select({
      id: crops.id,
      nameEn: crops.nameEn,
      nameNe: crops.nameNe,
      isActive: crops.isActive,
    })
    .from(crops)
    .where(eq(crops.isActive, true))
    .orderBy(crops.nameEn);

  return cropsResultSchema.parse(rows);
}

export async function getDistricts(): Promise<DistrictItem[]> {
  const rows = await db
    .select({
      id: districts.id,
      nameEn: districts.nameEn,
      nameNe: districts.nameNe,
      province: districts.province,
    })
    .from(districts)
    .orderBy(districts.nameEn);

  return districtsResultSchema.parse(rows);
}

export async function getMunicipalities(
  districtId: number,
): Promise<MunicipalityItem[]> {
  const rows = await db
    .select({
      id: municipalities.id,
      districtId: municipalities.districtId,
      nameEn: municipalities.nameEn,
      nameNe: municipalities.nameNe,
      type: municipalities.type,
    })
    .from(municipalities)
    .where(eq(municipalities.districtId, districtId))
    .orderBy(municipalities.nameEn);

  return municipalitiesResultSchema.parse(rows);
}

export async function getAgriOffices(
  districtId?: number,
): Promise<AgriOfficeItem[]> {
  const conditions = [eq(agriOffices.isActive, true)];
  if (districtId !== undefined) {
    conditions.push(eq(agriOffices.districtId, districtId));
  }

  const rows = await db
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

  return agriOfficesResultSchema.parse(rows);
}
