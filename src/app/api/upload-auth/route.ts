import { getUploadAuth } from "@/server/storage";
import { getUploadAuthParams } from "@imagekit/next/server";

export async function GET() {
  const { token, expire, signature ,publicKey} =getUploadAuth()

  return Response.json({
    token,
    expire,
    signature,
    publicKey,
  });
}
