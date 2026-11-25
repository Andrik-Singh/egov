import { z } from "zod";

/** Client-side validation schema matching backend reportSubmissionSchema */
export const reportFormSchema = z.object({
  cropId: z.number().int().positive({ message: "Crop is required" }),
  suspectedDiseaseId: z.number().int().positive().optional(),
  symptomsText: z
    .string()
    .min(1, "Symptoms are required")
    .max(5000, "Symptoms too long"),
  severity: z.enum(["low", "moderate", "high", "unknown"]),
  observedOn: z.date({ message: "Observation date is required" }),
  districtId: z.number().int().positive({ message: "District is required" }),
  municipalityId: z.number().int().positive().optional(),
  wardNo: z.number().int().min(1).max(35).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  channel: z.enum(["web", "sms", "office_assisted"]),
  farmerId: z.number().int().positive().optional(),
});

export type ReportFormData = z.infer<typeof reportFormSchema>;

/** Photo file validation */
export const photoFileSchema = z.object({
  file: z.instanceof(File),
  preview: z.string().url(),
  compressedFile: z.instanceof(File).optional(),
});

export type PhotoFile = z.infer<typeof photoFileSchema>;

// Config constants (match backend)
export const REPORT_CONFIG = {
  maxPhotos: 5,
  maxPhotoSizeMb: 5,
  maxPhotoSizeBytes: 5 * 1024 * 1024,
  allowedMimeTypes: ["image/jpeg", "image/png"] as const,
  compression: {
    maxDimension: 1920,
    quality: 0.8,
    outputType: "image/jpeg" as const,
  },
};
