import { z } from "zod";
import {
  muniTypeSchema,
  nepalPhoneSchema,
  nonEmptyString,
  officeLevelSchema,
  pathogenTypeSchema,
} from "..";

const id = z.number().int().positive();

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v === "" ? undefined : v));

const requiredText = (max: number, label = "This field") =>
  z.string().trim().min(1, `${label} is required`).max(max);

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export const photoSchema = z.object({
  url: z.string().trim().url("Must be a valid URL").max(2048),
  fileSize: z
    .number()
    .int()
    .positive("File size must be greater than 0")
    .max(MAX_PHOTO_BYTES, "Photo must be 5 MB or smaller"),
  fileId: z.string().min(1),
  fileName: z.string().optional(),
});
export type PhotoInput = z.infer<typeof photoSchema>;

const photosField = z.array(photoSchema).max(10).default([]);

export const districtBase = z.object({
  nameEn: requiredText(80, "English name"),
  nameNe: optionalText(80),
  province: requiredText(60, "Province"),
});
export const districtCreateSchema = districtBase;
export const districtUpdateSchema = districtBase.partial();
export type DistrictInput = z.infer<typeof districtCreateSchema>;

export const municipalityBase = z.object({
  districtId: z.number().int().positive(),
  nameEn: nonEmptyString.max(100),
  nameNe: z.string().max(100).optional(),
  type: muniTypeSchema,
});
export const municipalityCreateSchema = municipalityBase;
export const municipalityUpdateSchema = municipalityBase.partial();
export type MunicipalityInput = z.infer<typeof municipalityCreateSchema>;

export const officeBase = z.object({
  name: requiredText(150, "Office name"),
  level: officeLevelSchema,
  districtId: id,
  municipalityId: id.optional(),
  phone: nepalPhoneSchema,
  whatsappNo: nepalPhoneSchema,
  email: z.string().trim().email("Invalid email").max(150).optional(),
  address: optionalText(255),
  isActive: z.boolean().default(true),
});

export const officeCreateSchema = officeBase.refine(
  (o) => o.level !== "municipal" || o.municipalityId !== undefined,
  {
    message: "Municipal-level offices must have a municipality",
    path: ["municipalityId"],
  },
);
export const officeUpdateSchema = officeBase.partial();
export type OfficeInput = z.infer<typeof officeCreateSchema>;

export const cropBase = z.object({
  nameEn: requiredText(80, "English name"),
  nameNe: optionalText(80),
  scientificName: optionalText(80),
  category: optionalText(100),
  season: optionalText(100),
  content: z.unknown().optional(),
  isActive: z.boolean().default(true),
  photos: photosField,
});
export const cropCreateSchema = cropBase;
export const cropUpdateSchema = cropBase.partial();
export type CropInput = z.infer<typeof cropCreateSchema>;

export const diseaseBase = z.object({
  nameEn: requiredText(150, "English name"),
  nameNe: optionalText(150),
  pathogenName: optionalText(150),
  pathogenType: pathogenTypeSchema,
  symptoms: optionalText(5000),
  treatment: optionalText(5000),
  content: z.unknown().optional(),
  isActive: z.boolean().default(true),
  photos: photosField,
});
export const diseaseCreateSchema = diseaseBase;
export const diseaseUpdateSchema = diseaseBase.partial();
export type DiseaseInput = z.infer<typeof diseaseCreateSchema>;

export const cropDiseaseSchema = z.object({
  cropId: id,
  diseaseId: id,
  description: optionalText(2000),
  photos: photosField,
});
export type CropDiseaseInput = z.infer<typeof cropDiseaseSchema>;
