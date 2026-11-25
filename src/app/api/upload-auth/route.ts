import { getUploadAuthParams } from "@/server/storage";

export async function GET() {
  const { token, expire, signature, publicKey } = getUploadAuthParams();

  return Response.json({
    token,
    expire,
    signature,
    publicKey,
  });
}