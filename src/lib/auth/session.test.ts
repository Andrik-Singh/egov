import { beforeEach, describe, expect, it, vi } from "vitest";
import { redirect } from "next/navigation";
import { db } from "../db";
import { auth } from "./auth";
import {
  getRoles,
  getYourRoles,
  getDistrictScope,
  requireRole,
  requireAdmin,
  requireDistrictScope,
  getRedirectPath,
  getSession,
} from "./session";

vi.mock("./db", () => ({
  db: { select: vi.fn() },
}));

vi.mock("./auth", () => ({
  auth: { api: { getSession: vi.fn() } },
}));

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
}));

// The real redirect() throws a special NEXT_REDIRECT error. Mock it so it
// throws a readable error that includes the target path.
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string): never => {
    throw new Error(`REDIRECT:${path}`);
  }),
}));

/** Builds a drizzle-style chain, e.g. ["from", "where"] => { from: () => ({ where: () => result }) } */
function chain(methods: string[], result: unknown) {
  const reversed = [...methods].reverse();
  let node: any = { [reversed[0]]: vi.fn().mockResolvedValue(result) };
  for (const method of reversed.slice(1)) {
    node = { [method]: vi.fn().mockReturnValue(node) };
  }
  return node;
}

const rolesQuery = (roles: string[]) =>
  chain(
    ["from", "where"],
    roles.map((role) => ({ role })),
  );

const districtQuery = (rows: { districtId: number }[]) =>
  chain(["from", "where", "limit"], rows);

describe("Session Helpers", () => {
  const mockUserId = "test-user-id";
  const mockSession = { user: { id: mockUserId } };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth.api.getSession).mockResolvedValue(mockSession as any);
  });

  describe("getSession", () => {
    it("returns the current session", async () => {
      await expect(getSession()).resolves.toEqual(mockSession);
    });
  });

  describe("getRoles", () => {
    it("returns user roles from the database", async () => {
      vi.mocked(db.select).mockReturnValue(
        rolesQuery(["farmer", "office"]) as any,
      );

      await expect(getRoles(mockUserId)).resolves.toEqual(["farmer", "office"]);
    });

    it("returns an empty array for a user with no roles", async () => {
      vi.mocked(db.select).mockReturnValue(rolesQuery([]) as any);

      await expect(getRoles(mockUserId)).resolves.toEqual([]);
    });
  });

  describe("getYourRoles", () => {
    it("returns the signed-in user's roles", async () => {
      vi.mocked(db.select).mockReturnValue(rolesQuery(["lab"]) as any);

      await expect(getYourRoles()).resolves.toEqual(["lab"]);
    });

    it("redirects to /login when there is no session", async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue(null as any);

      await expect(getYourRoles()).rejects.toThrow("REDIRECT:/login");
      expect(redirect).toHaveBeenCalledWith("/login");
      expect(db.select).not.toHaveBeenCalled();
    });
  });

  describe("requireAuthAndRoles", () => {
    it("returns the session user and roles when the user has the required role", async () => {
      vi.mocked(db.select).mockReturnValue(rolesQuery(["scientist"]) as any);

      await expect(requireRole("scientist")).resolves.toEqual({
        user: { id: mockUserId },
        roles: ["scientist"],
      });
    });

    it("includes all of the user's roles, not just the required one", async () => {
      vi.mocked(db.select).mockReturnValue(
        rolesQuery(["scientist", "lab"]) as any,
      );

      const result = await requireRole("lab");

      expect(result.roles).toEqual(["scientist", "lab"]);
    });

    it("redirects to /login when the user is not authenticated", async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue(null as any);

      await expect(requireRole("scientist")).rejects.toThrow(
        "REDIRECT:/login",
      );
      expect(redirect).toHaveBeenCalledWith("/login");
      expect(db.select).not.toHaveBeenCalled();
    });

    it("redirects to /forbidden when the user lacks the required role", async () => {
      vi.mocked(db.select).mockReturnValue(rolesQuery(["farmer"]) as any);

      await expect(requireRole("scientist")).rejects.toThrow(
        "REDIRECT:/forbidden",
      );
      expect(redirect).toHaveBeenCalledWith("/forbidden");
    });

    it("redirects to /forbidden when the user has no roles", async () => {
      vi.mocked(db.select).mockReturnValue(rolesQuery([]) as any);

      await expect(requireRole("admin")).rejects.toThrow(
        "REDIRECT:/forbidden",
      );
      expect(redirect).toHaveBeenCalledWith("/forbidden");
    });
  });

  describe("requireAdmin", () => {
    it("resolves for an admin", async () => {
      vi.mocked(db.select).mockReturnValue(rolesQuery(["admin"]) as any);

      await expect(requireAdmin()).resolves.toBeUndefined();
    });

    it("redirects to /forbidden for a non-admin", async () => {
      vi.mocked(db.select).mockReturnValue(rolesQuery(["office"]) as any);

      await expect(requireAdmin()).rejects.toThrow("REDIRECT:/forbidden");
      expect(redirect).toHaveBeenCalledWith("/forbidden");
    });

    it("redirects to /login when not signed in", async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue(null as any);

      await expect(requireAdmin()).rejects.toThrow("REDIRECT:/login");
    });
  });

  describe("getDistrictScope", () => {
    it("returns the district ID for office staff", async () => {
      vi.mocked(db.select).mockReturnValue(
        districtQuery([{ districtId: 5 }]) as any,
      );

      await expect(getDistrictScope(mockUserId)).resolves.toBe(5);
    });

    it("returns null for users without a staff profile", async () => {
      vi.mocked(db.select).mockReturnValue(districtQuery([]) as any);

      await expect(getDistrictScope(mockUserId)).resolves.toBeNull();
    });
  });

  describe("requireDistrictScope", () => {
    it("allows office staff in their own district", async () => {
      vi.mocked(db.select)
        .mockReturnValueOnce(rolesQuery(["office"]) as any)
        .mockReturnValueOnce(districtQuery([{ districtId: 5 }]) as any);

      await expect(
        requireDistrictScope(mockUserId, 5),
      ).resolves.toBeUndefined();
    });

    it("throws FORBIDDEN_DISTRICT when office staff access another district", async () => {
      vi.mocked(db.select)
        .mockReturnValueOnce(rolesQuery(["office"]) as any)
        .mockReturnValueOnce(districtQuery([{ districtId: 5 }]) as any);

      await expect(requireDistrictScope(mockUserId, 3)).rejects.toThrow(
        "FORBIDDEN_DISTRICT",
      );
    });

    it("throws FORBIDDEN_DISTRICT when office staff have no district profile", async () => {
      vi.mocked(db.select)
        .mockReturnValueOnce(rolesQuery(["office"]) as any)
        .mockReturnValueOnce(districtQuery([]) as any);

      await expect(requireDistrictScope(mockUserId, 5)).rejects.toThrow(
        "FORBIDDEN_DISTRICT",
      );
    });

    it("lets non-office roles bypass the district check", async () => {
      vi.mocked(db.select).mockReturnValue(rolesQuery(["scientist"]) as any);

      await expect(
        requireDistrictScope(mockUserId, 999),
      ).resolves.toBeUndefined();
      // Only the roles query should run; no district lookup.
      expect(db.select).toHaveBeenCalledTimes(1);
    });
  });

  describe("getRedirectPath", () => {
    it.each([
      [["admin"], "/admin"],
      [["scientist"], "/scientist"],
      [["lab"], "/lab"],
      [["office"], "/office"],
      [["farmer"], "/my"],
      [[], "/"],
    ] as const)("maps %j to %s", (roles, expected) => {
      expect(getRedirectPath([...roles])).toBe(expected);
    });

    it("prefers the highest-priority role when the user has several", () => {
      expect(getRedirectPath(["farmer", "office", "admin"])).toBe("/admin");
      expect(getRedirectPath(["farmer", "lab"])).toBe("/lab");
    });
  });
});
