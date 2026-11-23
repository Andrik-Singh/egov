import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  agriOffices,
  cropDiseasePhotos,
  cropDiseases,
  cropPhotos,
  crops,
  diseasePhotos,
  diseases,
  districts,
  municipalities,
} from "@/lib/db/schema/business-schema";
import { CropItem, cropsResultSchema, DistrictItem, districtsResultSchema, MunicipalityItem, municipalitiesResultSchema, AgriOfficeItem, agriOfficesResultSchema } from "../validators/get/references";
import { assertOwnStorage } from "@/lib/utils";
import { requireAuthAndRoles } from "@/lib/session";
import { CropDiseaseInput, CropInput, DiseaseInput, MunicipalityInput, OfficeInput } from "../validators/post/references";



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
export async function getAllMunicipality():Promise<MunicipalityItem[]> {
  const rows = await db
    .select({
      id: municipalities.id,
      districtId: municipalities.districtId,
      nameEn: municipalities.nameEn,
      nameNe: municipalities.nameNe,
      type: municipalities.type,
    })
    .from(municipalities)
    .orderBy(municipalities.nameEn);
  return municipalitiesResultSchema.parse(rows)
}
export async function getMunicipalityByDistrict(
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
export async function createMunicipality(input: MunicipalityInput) {
  await requireAuthAndRoles("admin");
  const [row] = await db.insert(municipalities).values(input).returning();
  return row;
}

export async function createOffice(input: OfficeInput) {
  await requireAuthAndRoles("admin");

  if (input.municipalityId) {
    const [muni] = await db
      .select({ districtId: municipalities.districtId })
      .from(municipalities)
      .where(eq(municipalities.id, input.municipalityId))
      .limit(1);
    if (!muni || muni.districtId !== input.districtId) {
      throw new Error("MUNICIPALITY_MISMATCH");
    }
  }

  const [row] = await db
    .insert(agriOffices)
    .values({ ...input, email: input.email || null })
    .returning();
  return row;
}

export async function createCrop(input: CropInput) {
  await requireAuthAndRoles("admin");
  const { photos, ...fields } = input;
  assertOwnStorage(photos);

  return db.transaction(async (tx) => {
    const [crop] = await tx.insert(crops).values(fields).returning();

    if (photos.length > 0) {
      await tx.insert(cropPhotos).values(
        photos.map((p) => ({
          cropId: crop.id,
          url: p.url,
          fileId: p.fileId,
          fileSize: p.fileSize,
        })),
      );
    }
    return { ...crop, photos };
  });
}

export async function createDisease(input: DiseaseInput) {
  await requireAuthAndRoles("admin");
  const { photos, ...fields } = input;
  assertOwnStorage(photos);

  return db.transaction(async (tx) => {
    const [disease] = await tx.insert(diseases).values(fields).returning();

    if (photos.length > 0) {
      await tx.insert(diseasePhotos).values(
        photos.map((p) => ({
          diseaseId: disease.id,
          url: p.url,
          fileId: p.fileId,
          fileSize: p.fileSize,
        })),
      );
    }
    return { ...disease, photos };
  });
}

export async function createCropDisease(input: CropDiseaseInput) {
  await requireAuthAndRoles("admin");
  const { photos, ...fields } = input;
  assertOwnStorage(photos);

  return db.transaction(async (tx) => {
    const [link] = await tx.insert(cropDiseases).values(fields).returning();

    if (photos.length > 0) {
      await tx.insert(cropDiseasePhotos).values(
        photos.map((p) => ({
          cropId: link.cropId,
          diseaseId:link.diseaseId,
          url: p.url,
          fileId: p.fileId,
          fileSize: p.fileSize,
        })),
      );
    }
    return { ...link, photos };
  });
}
