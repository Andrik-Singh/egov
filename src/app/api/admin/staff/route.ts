import { createApiResponse, handleApiError } from "@/server/actions/http";
import { getSession, getRoles } from "@/lib/auth/session";
import { staffCreateSchema, staffFiltersSchema } from "@/server/validators";
import { createStaff, listStaff } from "@/server/services/admin";

async function requireAdmin() {
  const session = await getSession();
  if (!session?.user) throw new Error("UNAUTHORIZED");
  const roles = await getRoles(session.user.id);
  if (!roles.includes("admin")) throw new Error("FORBIDDEN");
  return session.user;
}

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return handleApiError(new Error("UNAUTHORIZED"));
    }

    const { searchParams } = new URL(request.url);
    const filters = {
      search: searchParams.get("search") || undefined,
      role: searchParams.get("role") || undefined,
      districtId: searchParams.get("districtId")
        ? Number(searchParams.get("districtId"))
        : undefined,
      officeId: searchParams.get("officeId")
        ? Number(searchParams.get("officeId"))
        : undefined,
      banned: searchParams.get("banned")
        ? searchParams.get("banned") === "true"
        : undefined,
      page: searchParams.get("page")
        ? Number(searchParams.get("page"))
        : undefined,
      pageSize: searchParams.get("pageSize")
        ? Number(searchParams.get("pageSize"))
        : undefined,
    };

    const parsed = staffFiltersSchema.safeParse(filters);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const result = await listStaff(session.user.id, parsed.data);
    return createApiResponse(result.data, {
      page: result.page,
      pageSize: result.pageSize,
      total: result.total,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAdmin();
    const body = await request.json();

    const parsed = staffCreateSchema.safeParse(body);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const result = await createStaff(parsed.data);

    return createApiResponse(result, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
