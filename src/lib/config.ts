// config.ts

const isDev = process.env.NODE_ENV === "development";

export const env = {
  // Database
  DATABASE_URL: process.env.DATABASE_URL!,

  // Better Auth
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET!,
  // Automatically switches between local and production
  BETTER_AUTH_URL: isDev
    ? "http://localhost:3000"
    : process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL!,
  NEXT_PUBLIC_APP_URL: isDev
    ? "http://localhost:3000"
    : process.env.NEXT_PUBLIC_APP_URL!,

  // OTP / SMS
  SMS_PROVIDER: (process.env.SMS_PROVIDER as "console" | "twilio") || "console",
  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID || "",
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN || "",
  TWILIO_VERIFY_SERVICE_SID: process.env.TWILIO_VERIFY_SERVICE_SID || "",

  // Object storage
  STORAGE_DRIVER: (process.env.STORAGE_DRIVER as "local" | "s3") || "local",
  STORAGE_BUCKET: process.env.STORAGE_BUCKET || "",
  STORAGE_ACCESS_KEY: process.env.STORAGE_ACCESS_KEY || "",
  STORAGE_SECRET_KEY: process.env.STORAGE_SECRET_KEY || "",
  STORAGE_ENDPOINT: process.env.STORAGE_ENDPOINT || "",

  // Cron
  CRON_SECRET: process.env.CRON_SECRET!,

  // Report photos
  MAX_PHOTO_SIZE_MB: Number(process.env.MAX_PHOTO_SIZE_MB) || 5,
  MAX_PHOTOS_PER_REPORT: Number(process.env.MAX_PHOTOS_PER_REPORT) || 5,
} as const;

// Optional grouped helpers (cleaner to use in the app)
export const auth = {
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL, // ← use this for Better Auth
  appURL: env.NEXT_PUBLIC_APP_URL,
};

export const sms = {
  provider: env.SMS_PROVIDER,
  twilio: {
    accountSid: env.TWILIO_ACCOUNT_SID,
    authToken: env.TWILIO_AUTH_TOKEN,
    verifyServiceSid: env.TWILIO_VERIFY_SERVICE_SID,
  },
};

export const storage = {
  driver: env.STORAGE_DRIVER,
  bucket: env.STORAGE_BUCKET,
  accessKey: env.STORAGE_ACCESS_KEY,
  secretKey: env.STORAGE_SECRET_KEY,
  endpoint: env.STORAGE_ENDPOINT,
};

export const cron = {
  secret: env.CRON_SECRET,
};

export const reports = {
  maxPhotoSizeMb: env.MAX_PHOTO_SIZE_MB,
  maxPhotosPerReport: env.MAX_PHOTOS_PER_REPORT,
  maxPhotoSizeBytes: env.MAX_PHOTO_SIZE_MB * 1024 * 1024,
};
