import ImageKit from "imagekit";

const UPLOAD_URL = "https://upload.imagekit.io/api/v1/files/upload";

let client: ImageKit | null = null;

function getClient(): ImageKit {
  if (!client) {
    client = new ImageKit({
      publicKey: process.env.IMAGEKIT_PUBLIC_KEY!,
      privateKey: process.env.IMAGEKIT_PRIVATE_KEY!,
      urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT!,
    });
  }
  return client;
}

/** Get upload authentication parameters for direct browser upload to ImageKit. */
export function getUploadAuthParams() {
  const auth = getClient().getAuthenticationParameters();
  return {
    ...auth,
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY!,
    uploadUrl: UPLOAD_URL,
  };
}

export function isOwnUrl(url: string): boolean {
  return url.startsWith(`${process.env.IMAGEKIT_URL_ENDPOINT}/`);
}

/** Generate a storage key for a report photo: /reports/{reportCode}/photo-{n}.{ext} */
export function generateStorageKey(reportId: number, originalName: string): string {
  const ext = originalName.split(".").pop()?.toLowerCase() || "jpg";
  const isPng = ext === "png";
  const finalExt = isPng ? "png" : "jpg";
  // The report code will be generated after insert, so we use a placeholder
  // The actual path will be corrected after the report is created
  return `/reports/temp-${reportId}/photo-${Date.now()}.${finalExt}`;
}

/** Generate the final storage key after report code is known. */
export function generateFinalStorageKey(reportCode: string, photoIndex: number, mimeType: string): string {
  const ext = mimeType === "image/png" ? "png" : "jpg";
  return `/reports/${reportCode}/photo-${photoIndex}.${ext}`;
}

export async function getFileInfo(fileId: string) {
  const f = await getClient().getFileDetails(fileId);
  return { fileId: f.fileId, url: f.url, size: f.size };
}

export async function uploadPhoto(file: File) {}

export async function deleteFile(fileId: string): Promise<void> {
  try {
    await getClient().deleteFile(fileId);
  } catch (err) {
    if ((err as { statusCode?: number })?.statusCode === 404) return;
    throw err;
  }
}

export async function deleteFiles(fileIds: string[]) {
  await Promise.allSettled(fileIds.map(deleteFile));
}