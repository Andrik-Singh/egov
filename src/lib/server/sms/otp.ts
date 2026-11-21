import twilio from "twilio";

/**
 * OTP delivery for the Better Auth phoneNumber plugin.
 *
 * SMS_PROVIDER=console  Development. Better Auth generates and checks the code; we print it.
 * SMS_PROVIDER=twilio   Production. Twilio Verify generates, sends and checks the code.
 */

type Provider = "console" | "twilio";

const provider: Provider =
  process.env.SMS_PROVIDER === "twilio" ? "twilio" : "console";

function getVerifyService() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID;
  if (!sid || !token || !serviceSid) {
    throw new Error(
      "Twilio is selected but TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN or TWILIO_VERIFY_SERVICE_SID is missing.",
    );
  }
  return twilio(sid, token).verify.v2.services(serviceSid);
}

// Created lazily so the app still boots in development without Twilio variables.
let verifyService: ReturnType<typeof getVerifyService> | undefined;
const verify = () => (verifyService ??= getVerifyService());

/** Hide most of the number in logs. */
const mask = (phone: string) => phone.replace(/\d(?=\d{3})/g, "*");

export async function sendOtp(data: { phoneNumber: string; code: string }) {
  if (provider === "console") {
    console.log(`[OTP:dev] ${data.phoneNumber} -> ${data.code}`);
    return;
  }
  try {
    await verify().verifications.create({
      to: data.phoneNumber,
      channel: "sms",
    });
  } catch (err) {
    console.error(
      `[OTP] Twilio send failed for ${mask(data.phoneNumber)}`,
      err,
    );
    // Do not leak provider details to the client.
    throw new Error("Could not send the verification code. Please try again.");
  }
}

/** Only used with Twilio: Twilio checks the code, not Better Auth. */
export async function verifyOtp(data: { phoneNumber: string; code: string }) {
  try {
    const check = await verify().verificationChecks.create({
      to: data.phoneNumber,
      code: data.code,
    });
    return check.status === "approved";
  } catch (err) {
    // Twilio returns 404 when the code expired or was already used.
    console.error(
      `[OTP] Twilio check failed for ${mask(data.phoneNumber)}`,
      err,
    );
    return false;
  }
}

export const usingTwilio = provider === "twilio";
