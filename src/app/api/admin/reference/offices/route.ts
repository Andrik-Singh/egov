import { createApiResponse, handleApiError } from "@/server/actions/http";
import { getSession, getRoles } from "@/lib/auth/session";
import { createOffice } from "@/server/services/admin";
import { officeCreateSchema } from "@/server/validators";

async function requireAdmin() {
  const session = await getSession();
  if (!session?.user) throw new Error("UNAUTHORIZED");
  const roles = await getRoles(session.user.id);
  if (!roles.includes("admin")) throw new Error("FORBIDDEN");
  return session.user;
}

export async function POST(request: Request) {
  try {
    const user = await requireAdmin();
    const body = await request.json();

    const parsed = officeCreateSchema.safeParse(body);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const result = await createOffice({ ...parsed.data, requesterId: user.id });
    return createApiResponse(result, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
