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

export function getUploadAuth() {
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

export async function getFileInfo(fileId: string) {
  const f = await getClient().getFileDetails(fileId);
  return { fileId: f.fileId, url: f.url, size: f.size };
}
export async function uploadPhoto(file: File) {

}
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
