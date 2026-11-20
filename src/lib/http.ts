import { z } from "zod";

/** Standard success response shape. */
export interface ApiResponse<T> {
  data: T;
  page?: number;
  pageSize?: number;
  total?: number;
}

/** Standard error response shape. */
export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string[]>;
  };
}

/** Create a standard success response. */
export function createApiResponse<T>(
  data: T,
  pagination?: { page: number; pageSize: number; total: number },
  status = 200,
): Response {
  const body: ApiResponse<T> = { data };
  if (pagination) {
    body.page = pagination.page;
    body.pageSize = pagination.pageSize;
    body.total = pagination.total;
  }
  return Response.json(body, { status });
}

/** Handle errors and return standard error response. */
export function handleApiError(error: unknown): Response {
  // Zod validation error
  if (error instanceof z.ZodError) {
    return Response.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request data",
          fields: error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    );
  }

  // Known error codes
  if (error instanceof Error) {
    switch (error.message) {
      case "UNAUTHORIZED":
        return Response.json(
          {
            error: { code: "UNAUTHORIZED", message: "Authentication required" },
          },
          { status: 401 },
        );
      case "FORBIDDEN":
        return Response.json(
          { error: { code: "FORBIDDEN", message: "Access forbidden" } },
          { status: 403 },
        );
      case "FORBIDDEN_DISTRICT":
        return Response.json(
          {
            error: {
              code: "FORBIDDEN_DISTRICT",
              message: "Access forbidden: not in your district",
            },
          },
          { status: 403 },
        );
      case "NOT_FOUND":
        return Response.json(
          { error: { code: "NOT_FOUND", message: "Resource not found" } },
          { status: 404 },
        );
      case "PHONE_EXISTS":
        return Response.json(
          {
            error: {
              code: "CONFLICT",
              message: "Phone number already registered",
              fields: { phone: ["This phone number is already registered"] },
            },
          },
          { status: 409 },
        );
      case "USER_ALREADY_LINKED":
        return Response.json(
          {
            error: {
              code: "CONFLICT",
              message: "User already has a farmer profile",
            },
          },
          { status: 409 },
        );
      case "FARMER_ALREADY_LINKED":
        return Response.json(
          {
            error: {
              code: "CONFLICT",
              message: "Farmer already has a login account",
            },
          },
          { status: 409 },
        );
      case "INVALID_ID":
        return Response.json(
          { error: { code: "BAD_REQUEST", message: "Invalid ID" } },
          { status: 400 },
        );
      case "INVALID_TRANSITION":
        return Response.json(
          {
            error: {
              code: "INVALID_TRANSITION",
              message: "Invalid status transition",
            },
          },
          { status: 409 },
        );
    }
  }

  // Unknown error
  console.error("API Error:", error);
  return Response.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred",
      },
    },
    { status: 500 },
  );
}
