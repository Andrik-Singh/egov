import { PhotoInput } from "@/server/validators/post/references";

export { cn } from "cn";
export const toE164 = (local: string) => `+977${local}`;
export function assertOwnStorage(photos: PhotoInput[]) {
  const origin = process.env.IMAGEKIT_URL_ENDPOINT;
  if (!origin) throw new Error("IMAGEKIT_URL_ENDPOINT is not set");
  if (photos.some((p) => !p.url.startsWith(`${origin}/`))) {
    throw new Error("INVALID_PHOTO_URL");
  }
}
