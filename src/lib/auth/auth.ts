import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth/minimal";
import { admin, phoneNumber } from "better-auth/plugins";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "../db";
import * as authSchema from "../db/schema/auth-schema";
import { farmers } from "../db/schema/business-schema"; // adjust to where your app schema lives
import { sendOtp, usingTwilio, verifyOtp } from "@/server/sms/otp";

/** Nepal mobile numbers in E.164 form: +977 then 9[6-8] and 8 more digits. The form should convert 98XXXXXXXX to +97798XXXXXXXX. */
const NEPAL_MOBILE = /^\+9779[678]\d{8}$/;

export const auth = betterAuth({
  appName: "NPPRC-DRES",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: process.env.NEXT_PUBLIC_APP_URL
    ? [process.env.NEXT_PUBLIC_APP_URL]
    : [],

  database: drizzleAdapter(db, {
    provider: "pg",
    schema: authSchema,
  }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },

  rateLimit: {
    enabled: true,
    customRules: {
      "/phone-number/send-otp": { window: 60, max: 1 },
      "/phone-number/verify": { window: 60, max: 5 },
      "/phone-number/request-password-reset": { window: 300, max: 3 },
    },
  },

  plugins: [
    phoneNumber({
      otpLength: 6,
      expiresIn: 300,
      allowedAttempts: 3,
      phoneNumberValidator: (value) => NEPAL_MOBILE.test(value),
      requireVerification: true,

      sendOTP: sendOtp,
      sendPasswordResetOTP: sendOtp,
      ...(usingTwilio ? { verifyOTP: verifyOtp } : {}),

      signUpOnVerification: {
        getTempEmail: (phone) =>
          `${phone.replace("+", "")}@phone.npprc.invalid`,
        getTempName: (phone) => phone,
      },
      callbackOnVerification: async ({ phoneNumber: phone, user }) => {
        await db
          .update(farmers)
          .set({ userId: user.id })
          .where(and(eq(farmers.phone, phone), isNull(farmers.userId)));
      },
    }),
    admin(),
  ],
});
