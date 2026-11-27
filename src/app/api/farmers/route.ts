import { db } from "@/lib/db";
import { listFarmers, registerFarmer } from "@/server/services/farmer";
import {
  farmerRegistrationSchema,
  reportFiltersSchema,
} from "@/server/validators";
import { getSession, getRoles } from "@/lib/auth/session";
import { createApiResponse, handleApiError } from "@/server/actions/http";

async function requireOfficeOrAdmin() {
  const session = await getSession();
  if (!session?.user) throw new Error("UNAUTHORIZED");
  const roles = await getRoles(session.user.id);
  if (!roles.includes("office") && !roles.includes("admin"))
    throw new Error("FORBIDDEN");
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
      districtId: searchParams.get("districtId")
        ? Number(searchParams.get("districtId"))
        : undefined,
      municipalityId: searchParams.get("municipalityId")
        ? Number(searchParams.get("municipalityId"))
        : undefined,
      status: searchParams.get("status") as "active" | "inactive" | undefined,
      hasLogin: searchParams.get("hasLogin")
        ? searchParams.get("hasLogin") === "true"
        : undefined,
      page: searchParams.get("page")
        ? Number(searchParams.get("page"))
        : undefined,
      pageSize: searchParams.get("pageSize")
        ? Number(searchParams.get("pageSize"))
        : undefined,
    };

    const result = await listFarmers(session.user.id, filters);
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
    const user = await requireOfficeOrAdmin();
    const body = await request.json();

    const parsed = farmerRegistrationSchema.safeParse(body);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const result = await registerFarmer({
      ...parsed.data,
      registeredBy: user.id,
    });

    return createApiResponse(result, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
