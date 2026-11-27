import {
  createCrop,
  createDisease,
  createMunicipality,
  createOffice,
} from "../services/references";
import { createApiResponse, handleApiError } from "@/server/actions/http";
import { revalidatePath } from "next/cache";
import {
  cropCreateSchema,
  diseaseCreateSchema,
  municipalityCreateSchema,
  officeCreateSchema,
} from "../validators/post/references";
import { normalizeFormInput } from "@/lib/utils";
export async function createMunicipalityAction(formData: unknown) {
  try {
    const raw = normalizeFormInput(formData)
    const parsed=municipalityCreateSchema.safeParse(raw)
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
    const raw = normalizeFormInput(formData)
    const parsed=cropCreateSchema.safeParse(raw)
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

export async function createDiseaseAction(formData: unknown) {
  try {
    const raw = normalizeFormInput(formData)
    const parsed=diseaseCreateSchema.safeParse(raw)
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

export async function createOfficeAction(formData: unknown) {
  try {
    const raw = normalizeFormInput(formData)
    const parsed=officeCreateSchema.safeParse(raw)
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
