import { z } from "zod";
export const cropItemSchema = z.object({
  id: z.number(),
  nameEn: z.string(),
  nameNe: z.string().nullable(),
  isActive: z.boolean(),
  photos: z.string().optional().nullable(),
  scientificName: z.string().nullable().optional(),
  season:z.string().optional().nullable(),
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

export const diseaseItemSchema = z.object({
  id: z.number(),
  nameEn: z.string(),
  nameNe: z.string().nullable(),
  pathogenName: z.string().nullable(),
  pathogenType: z.enum([
    "unknown",
    "other",
    "fungus",
    "bacterium",
    "virus",
    "nematode",
  ]),
  symptoms: z.string().nullable(),
  treatment: z.string().nullable(),
  content: z.unknown(),
  isActive: z.boolean(),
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
export const diseaseResultSchema = z.array(diseaseItemSchema);

export type CropItem = z.infer<typeof cropItemSchema>;
export type DistrictItem = z.infer<typeof districtItemSchema>;
export type MunicipalityItem = z.infer<typeof municipalityItemSchema>;
export type AgriOfficeItem = z.infer<typeof agriOfficeItemSchema>;
export type DiseaseItem = z.infer<typeof diseaseItemSchema>;
