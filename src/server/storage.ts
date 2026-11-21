/**
 * Storage layer for file uploads, backed by ImageKit in every environment
 * (dev, staging, prod).
 *
 * Flow:
 *   1. Server generates a key        -> generateStorageKey(reportId, filename)
 *   2. Server signs an upload        -> createUploadUrl(key)
 *   3. Client POSTs `fields` + file  -> ImageKit (response contains fileId)
 *   4. Server verifies the upload    -> confirmUpload(fileId, key)
 *   5. Server saves { storageKey, fileId } in the DB
 *   6. Later, delete                 -> deleteObject(fileId)
 *
 * Required env vars:
 *   IMAGEKIT_PUBLIC_KEY
 *   IMAGEKIT_PRIVATE_KEY
 *   IMAGEKIT_URL_ENDPOINT   e.g. https://ik.imagekit.io/your_id
 * Optional:
 *   STORAGE_KEY_PREFIX      e.g. "dev" -> keys become dev/reports/...
 *
 * Note: `import ImageKit from "imagekit"` needs `esModuleInterop: true`
 * in tsconfig (the package uses `export =`).
 */

import { randomUUID } from "crypto";
import ImageKit from "imagekit";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface UploadAuthParams {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
}

export interface CreateUploadUrlResult {
  /** Endpoint the client POSTs multipart/form-data to. */
  uploadUrl: string;
  /** Key the file will be stored under (no leading slash). */
  storageKey: string;
  /** Seconds until the signature expires. */
  expiresIn: number;
  /** Form fields the client must send alongside `file`. */
  fields: Record<string, string>;
}

export interface ConfirmedUpload {
  /** Store this in your DB; it is what deleteObject() needs. */
  fileId: string;
  storageKey: string;
  size: number;
  url: string;
}

export interface StorageService {
  createUploadUrl(
    storageKey: string,
    options?: { tags?: string[] },
  ): Promise<CreateUploadUrlResult>;
  confirmUpload(
    fileId: string,
    expectedStorageKey: string,
  ): Promise<ConfirmedUpload>;
  createDownloadUrl(
    storageKey: string,
    options?: { signed?: boolean; expiresIn?: number },
  ): Promise<string>;
  deleteObject(fileId: string): Promise<void>;
}

// ---------------------------------------------------------------------------
// Configuration / client (lazy singleton, fails fast with a clear error)
// ---------------------------------------------------------------------------

const IMAGEKIT_UPLOAD_ENDPOINT =
  "https://upload.imagekit.io/api/v1/files/upload";
const UPLOAD_EXPIRY_SECONDS = 30 * 60; // ImageKit allows at most 1 hour
const ALLOWED_EXTENSIONS = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
  "heic",
  "heif",
  "gif",
]);

/** A path segment must start with a letter/digit, so "." and ".." are rejected. */
const SEGMENT_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;
const FILE_ID_RE = /^[a-zA-Z0-9_-]+$/;

let client: ImageKit | null = null;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function getClient(): ImageKit {
  if (!client) {
    client = new ImageKit({
      publicKey: requireEnv("IMAGEKIT_PUBLIC_KEY"),
      privateKey: requireEnv("IMAGEKIT_PRIVATE_KEY"),
      urlEndpoint: requireEnv("IMAGEKIT_URL_ENDPOINT"),
    });
  }
  return client;
}

// ---------------------------------------------------------------------------
// Key helpers
// ---------------------------------------------------------------------------

function keyPrefix(): string {
  const raw = (process.env.STORAGE_KEY_PREFIX || "").replace(/^\/+|\/+$/g, "");
  if (!raw) return "";
  if (!raw.split("/").every((s) => SEGMENT_RE.test(s))) {
    throw new Error("Invalid STORAGE_KEY_PREFIX");
  }
  return `${raw}/`;
}

/** Validate any key coming from outside (DB, request body, etc.). */
function assertValidKey(storageKey: string): string {
  const key = storageKey.replace(/^\/+/, "");
  if (!key || !key.split("/").every((s) => SEGMENT_RE.test(s))) {
    throw new Error("Invalid storage key");
  }
  return key;
}

function extensionOf(key: string): string {
  const name = key.slice(key.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
}

/** A key we are willing to sign an upload for: valid, in our prefix, allowed type. */
function assertUploadKey(storageKey: string): string {
  const key = assertValidKey(storageKey);
  if (!key.startsWith(keyPrefix())) {
    throw new Error("Storage key does not match STORAGE_KEY_PREFIX");
  }
  if (!ALLOWED_EXTENSIONS.has(extensionOf(key))) {
    throw new Error("File type not allowed");
  }
  return key;
}

/**
 * Generate a unique storage key for a report photo.
 * Format: [prefix/]reports/{reportId}/photo-{timestamp}-{uuid}.{ext}
 */
export function generateStorageKey(reportId: number, filename: string): string {
  if (!Number.isInteger(reportId) || reportId < 0) {
    throw new Error("Invalid reportId");
  }
  const dot = filename.lastIndexOf(".");
  const rawExt = dot >= 0 ? filename.slice(dot + 1).toLowerCase() : "";
  const ext = ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : "jpg";
  const unique = `${Date.now()}-${randomUUID().slice(0, 8)}`;
  return `${keyPrefix()}reports/${reportId}/photo-${unique}.${ext}`;
}

// ---------------------------------------------------------------------------
// Upload
// ---------------------------------------------------------------------------

/** Signed auth params for ImageKit direct (client-side) upload. */
export async function getUploadAuthParams(): Promise<UploadAuthParams> {
  const ik = getClient();
  const expire = Math.floor(Date.now() / 1000) + UPLOAD_EXPIRY_SECONDS;
  // The SDK returns { token, expire, signature }.
  const auth = ik.getAuthenticationParameters(randomUUID(), expire);
  return {
    token: auth.token,
    expire: auth.expire,
    signature: auth.signature,
    publicKey: requireEnv("IMAGEKIT_PUBLIC_KEY"),
  };
}

/**
 * Create everything a client needs to upload directly to ImageKit under an
 * exact, server-generated key. The client sends a multipart POST to
 * `uploadUrl` with `fields` + `file`, and must return the `fileId` from
 * ImageKit's response so the server can call confirmUpload().
 */
export async function createUploadUrl(
  storageKey: string,
  options?: { tags?: string[] },
): Promise<CreateUploadUrlResult> {
  const key = assertUploadKey(storageKey);

  const lastSlash = key.lastIndexOf("/");
  const folder = lastSlash > 0 ? `/${key.slice(0, lastSlash)}` : "/";
  const fileName = key.slice(lastSlash + 1);

  const auth = await getUploadAuthParams();

  const fields: Record<string, string> = {
    fileName,
    folder,
    useUniqueFileName: "false", // keys are already unique (timestamp + uuid)
    overwriteFile: "false", // never replace an existing file
    publicKey: auth.publicKey,
    token: auth.token,
    expire: String(auth.expire),
    signature: auth.signature,
  };
  if (options?.tags?.length) {
    fields.tags = options.tags.join(",");
  }

  return {
    uploadUrl: IMAGEKIT_UPLOAD_ENDPOINT,
    storageKey: key,
    expiresIn: UPLOAD_EXPIRY_SECONDS,
    fields,
  };
}

/**
 * Verify a finished client upload. ImageKit's signature does not bind
 * fileName/folder, so a client could have changed them; this checks that the
 * file really landed at the key the server issued. If not, the stray file is
 * deleted and an error is thrown.
 */
export async function confirmUpload(
  fileId: string,
  expectedStorageKey: string,
): Promise<ConfirmedUpload> {
  if (!FILE_ID_RE.test(fileId)) {
    throw new Error("Invalid fileId");
  }
  const key = assertUploadKey(expectedStorageKey);
  const ik = getClient();

  const details = await ik.getFileDetails(fileId);

  if (details.filePath !== `/${key}`) {
    try {
      await deleteObject(fileId);
    } catch (cleanupError) {
      console.error(
        "Failed to clean up mismatched upload:",
        fileId,
        cleanupError,
      );
    }
    throw new Error("Uploaded file does not match the expected storage key");
  }

  return {
    fileId: details.fileId,
    storageKey: key,
    size: details.size,
    url: details.url,
  };
}

/** Convenience: generate a report-photo key and sign an upload for it. */
export async function createReportPhotoUpload(
  reportId: number,
  filename: string,
  options?: { tags?: string[] },
): Promise<CreateUploadUrlResult> {
  return createUploadUrl(generateStorageKey(reportId, filename), options);
}

// ---------------------------------------------------------------------------
// Download
// ---------------------------------------------------------------------------

/**
 * Create a download URL for a storage key.
 * Pass { signed: true } for private files (time-limited URL).
 */
export async function createDownloadUrl(
  storageKey: string,
  options?: { signed?: boolean; expiresIn?: number },
): Promise<string> {
  const key = assertValidKey(storageKey);
  const ik = getClient();

  if (options?.signed) {
    return ik.url({
      path: `/${key}`,
      signed: true,
      expireSeconds: options.expiresIn ?? 3600,
    });
  }
  return ik.url({ path: `/${key}` });
}

// ---------------------------------------------------------------------------
// Delete
// ---------------------------------------------------------------------------

function isNotFound(error: unknown): boolean {
  const e = error as {
    $ResponseMetadata?: { statusCode?: number };
    statusCode?: number;
  };
  return e?.$ResponseMetadata?.statusCode === 404 || e?.statusCode === 404;
}

/**
 * Delete an object by the ImageKit fileId you stored at upload time.
 * A file that is already gone counts as success; any other failure is thrown.
 */
export async function deleteObject(fileId: string): Promise<void> {
  if (!FILE_ID_RE.test(fileId)) {
    throw new Error("Invalid fileId");
  }
  try {
    await getClient().deleteFile(fileId);
  } catch (error) {
    if (isNotFound(error)) return;
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Service wrapper (same behaviour, for dependency injection / interfaces)
// ---------------------------------------------------------------------------

class ImageKitStorageService implements StorageService {
  createUploadUrl(storageKey: string, options?: { tags?: string[] }) {
    return createUploadUrl(storageKey, options);
  }

  confirmUpload(fileId: string, expectedStorageKey: string) {
    return confirmUpload(fileId, expectedStorageKey);
  }

  createDownloadUrl(
    storageKey: string,
    options?: { signed?: boolean; expiresIn?: number },
  ) {
    return createDownloadUrl(storageKey, options);
  }

  deleteObject(fileId: string) {
    return deleteObject(fileId);
  }
}

export function getStorageService(): StorageService {
  return new ImageKitStorageService();
}

/** Default export for convenience. Safe at import time: env is read lazily. */
export const storageService = getStorageService();
