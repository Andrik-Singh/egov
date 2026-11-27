import {type PhotoInput } from "@/server/validators/post/references";

export { cn } from "cn";
export const toE164 = (local: string) => `+977${local}`;
export function assertOwnStorage(photos: PhotoInput[]) {
  const origin = process.env.IMAGEKIT_URL_ENDPOINT;
  if (!origin) throw new Error("IMAGEKIT_URL_ENDPOINT is not set");
  if (photos.some((p) => !p.url.startsWith(`${origin}/`))) {
    throw new Error("INVALID_PHOTO_URL");
  }
}
export function formDataToObject(formData: FormData): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const [key, value] of formData.entries()) {
    if (value instanceof File && value.size === 0 && !value.name) {
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(result, key)) {
      const existing = result[key];
      result[key] = Array.isArray(existing)
        ? [...existing, value]
        : [existing, value];
    } else {
      result[key] = value;
    }
  }

  return result;
}

export function formDataToJson(
  formData: FormData,
  space?: number
): string {
  return JSON.stringify(formDataToObject(formData), null, space);
}
export function isFormData(value: unknown): value is FormData {
  return typeof FormData !== "undefined" && value instanceof FormData;
}

export function isPlainObject(
  value: unknown
): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
export function normalizeFormInput(input: unknown): Record<string, unknown> {
  if (isFormData(input)) {
    return formDataToObject(input);
  }
  if (isPlainObject(input)) {
    return input;
  }
  throw new TypeError("Expected FormData or a plain object");
}

export const ROUTES = {

}
