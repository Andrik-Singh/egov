import { requireAdmin } from "@/lib/session";
import { createCrop, createDisease, createMunicipality, createOffice } from "../services/references";
import { createApiResponse, handleApiError } from "@/lib/http";
import { revalidatePath } from "next/cache";
import { cropCreateSchema, diseaseCreateSchema, municipalityCreateSchema, officeCreateSchema } from "../validators/post/references";

export async function createMunicipalityAction(formData: FormData) {
  try {
    const user = await requireAdmin();
    const raw = Object.fromEntries(formData.entries());
    const parsed = municipalityCreateSchema.safeParse({
      districtId: Number(raw.districtId),
      nameEn: raw.nameEn,
      nameNe: raw.nameNe || undefined,
      type: raw.type,
    });

    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const result = await createMunicipality({
      ...parsed.data,
    });
    revalidatePath("/references");
    return createApiResponse(result, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function createCropAction(formData: unknown) {
  try {
    const user = await requireAdmin();
    const parsed = cropCreateSchema.safeParse(formData);

    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const result = await createCrop({ ...parsed.data });
    revalidatePath("/references");
    return createApiResponse(result, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function createDiseaseAction(formData: FormData) {
  try {
    const user = await requireAdmin();
    const raw = Object.fromEntries(formData.entries());
    const parsed = diseaseCreateSchema.safeParse({
      nameEn: raw.nameEn,
      nameNe: raw.nameNe || undefined,
      pathogenName: raw.pathogenName || undefined,
      pathogenType: raw.pathogenType || undefined,
      description: raw.description || undefined,
    });

    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const result = await createDisease({
      ...parsed.data,
    });
    revalidatePath("/references");
    return createApiResponse(result, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function createOfficeAction(formData: FormData) {
  try {
    const user = await requireAdmin();
    const raw = Object.fromEntries(formData.entries());
    const parsed = officeCreateSchema.safeParse({
      name: raw.name,
      level: raw.level,
      districtId: Number(raw.districtId),
      municipalityId: raw.municipalityId
        ? Number(raw.municipalityId)
        : undefined,
      phone: raw.phone || undefined,
      whatsappNo: raw.whatsappNo || undefined,
      email: raw.email || undefined,
      address: raw.address || undefined,
    });

    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const result = await createOffice({ ...parsed.data });
    revalidatePath("reference");
    revalidatePath("/office/directory");
    return createApiResponse(result, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
