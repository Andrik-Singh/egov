import { and, asc, desc, eq, ilike, or, SQL, sql } from "drizzle-orm";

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
import {
  CropItem,
  cropsResultSchema,
  DistrictItem,
  districtsResultSchema,
  MunicipalityItem,
  municipalitiesResultSchema,
  AgriOfficeItem,
  agriOfficesResultSchema,
  DiseaseItem,
} from "../validators/get/references";
import { assertOwnStorage } from "@/lib/utils";
import {  getYourRoles } from "@/lib/auth/session";
import {
  CropDiseaseInput,
  CropInput,
  DiseaseInput,
  MunicipalityInput,
  OfficeInput,
} from "../validators/post/references";
import { MunicipalityFilters } from "@/app/reference/municipalities/page";
import { AgriOfficeFilters, OFFICE_LEVELS } from "@/types/offices";

type GetCropsOptions = {
  search?: string;
  isActive?: 'active' | 'inactive' | 'all';
  order?: "asc" | "desc";
};

const toId = (v?: string) => {
  const n = Number(v);
  return v && Number.isInteger(n) ? n : undefined;
};


async function authorizeReference() {
  try {
    const data = await getYourRoles()
    const valid = data.includes('admin') || data.includes("scientist")
    if (!valid) throw new Error("FORBIDDEN")
    return true
  } catch (e) {
    throw e
  }
}

export async function getCrops(option:GetCropsOptions={}): Promise<CropItem[]> {
  const { search, isActive = 'true', order = "asc" } = option;
  const conditions = []
  if (isActive === 'active') {
    conditions.push(crops.isActive,true)
  } else if (isActive === 'inactive') {
    conditions.push(crops.isActive,false)
  }
  if (search && search.length > 3) {
    conditions.push(or(
      ilike(crops.nameEn, `%${search.trim()}%`),
      ilike(crops.nameNe, `%${search.trim()}%`),
    ))
  }
  const rows = await db
    .select({
      id: crops.id,
      nameEn: crops.nameEn,
      nameNe: crops.nameNe,
      scientificName: crops.scientificName,
      season: crops.season,
      isActive: crops.isActive,
      photos: sql<string | null>`(
        select ${cropPhotos.url}
        from ${cropPhotos}
        where ${cropPhotos.cropId} = ${crops.id}
        order by ${cropPhotos.fileId}
        limit 1
      )`,
    })
    .from(crops)
    .where(eq(crops.isActive, true))
    .orderBy(order === 'asc' ? asc(crops.nameEn) : desc(crops.nameEn));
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
  { q, type, sort = "az", districtId }: MunicipalityFilters = {},
): Promise<MunicipalityItem[]> {
  const term = q?.replace(/[\\%_]/g, "\\$&");

  const rows = await db
    .select({
      id: municipalities.id,
      districtId: municipalities.districtId,
      nameEn: municipalities.nameEn,
      nameNe: municipalities.nameNe,
      type: municipalities.type,
    })
    .from(municipalities)
    .where(
      and(
        districtId !== undefined ? eq(municipalities.districtId, districtId) : undefined,
        type ? eq(municipalities.type, type) : undefined,
        term
          ? or(
              ilike(municipalities.nameEn, `%${term}%`),
              ilike(municipalities.nameNe, `%${term}%`),
            )
          : undefined,
      ),
    )
    .orderBy(sort === "za" ? desc(municipalities.nameEn) : asc(municipalities.nameEn));

  return municipalitiesResultSchema.parse(rows);
}

export const getAllMunicipality = (filters?: Omit<MunicipalityFilters, "districtId">) =>
  getMunicipalities(filters);

export const getMunicipalityByDistrict = (
  districtId: number,
  filters?: Omit<MunicipalityFilters, "districtId">,
) => getMunicipalities({ ...filters, districtId });
export async function getDisease(diseaseId?: number):Promise<DiseaseItem[]> {
  const conditions = [];
  if (diseaseId !== undefined) {
    conditions.push(eq(diseases.id, diseaseId));
  }
  const rows = await db.select().from(diseases).where(and(...conditions)).orderBy(diseases.pathogenName)
  return rows
}

export async function getDiseaseByCrop(cropId: number) {
  return db
    .select({
      diseaseId: cropDiseases.diseaseId,
      diseaseNameEn: diseases.nameEn,
      diseaseNameNe: diseases.nameNe,
    })
    .from(cropDiseases)
    .innerJoin(
      diseases,
      eq(cropDiseases.diseaseId, diseases.id)
    )
    .where(eq(cropDiseases.cropId, cropId))
    .orderBy(cropDiseases.diseaseId);
}

export function parseAgriOfficeFilters(sp: {
  q?: string;
  level?: string;
  sort?: string;
  district?: string;
  municipality?: string;
}): AgriOfficeFilters {
  return {
    q: sp.q?.trim().slice(0, 80) || undefined,
    level: OFFICE_LEVELS.find((l) => l === sp.level),
    sort: sp.sort === "za" ? "za" : "az",
    districtId: toId(sp.district),
    municipalityId: toId(sp.municipality),
  };
}

export async function searchAgriOffices({
  q,
  level,
  sort = "az",
  districtId,
  municipalityId,
}: AgriOfficeFilters = {}): Promise<AgriOfficeItem[]> {
  const term = q?.replace(/[\\%_]/g, "\\$&");
  const like = `%${term}%`;
  const conditions :(SQL | undefined)[] = [eq(agriOffices.isActive, true)];

  if (districtId !== undefined) {
    conditions.push(eq(agriOffices.districtId, districtId));
  }

  if (municipalityId !== undefined) {
    conditions.push(eq(agriOffices.municipalityId, municipalityId));
  }

  if (level) {
    conditions.push(eq(agriOffices.level, level));
  }

  if (term && term.length>3) {
    conditions.push(
      or(
        ilike(agriOffices.name, like),
        ilike(agriOffices.address, like),
        ilike(districts.nameEn, like),
        ilike(districts.nameNe, like),
        ilike(municipalities.nameEn, like),
        ilike(municipalities.nameNe, like),
      ),
    );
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
    .leftJoin(municipalities, eq(agriOffices.municipalityId, municipalities.id))
    .where(and(...conditions))
    .orderBy(sort === "za" ? desc(agriOffices.name) : asc(agriOffices.name));

  return agriOfficesResultSchema.parse(rows);
}



export async function createMunicipality(input: MunicipalityInput) {
  await authorizeReference()
  const [row] = await db.insert(municipalities).values(input).returning();
  return row;
}

export async function createOffice(input: OfficeInput) {
  await authorizeReference()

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
  await authorizeReference();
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
  await authorizeReference();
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
  await authorizeReference();
  const { photos, ...fields } = input;
  assertOwnStorage(photos);

  return db.transaction(async (tx) => {
    const [link] = await tx.insert(cropDiseases).values(fields).returning();

    if (photos.length > 0) {
      await tx.insert(cropDiseasePhotos).values(
        photos.map((p) => ({
          cropId: link.cropId,
          diseaseId: link.diseaseId,
          url: p.url,
          fileId: p.fileId,
          fileSize: p.fileSize,
        })),
      );
    }
    return { ...link, photos };
  });
}
