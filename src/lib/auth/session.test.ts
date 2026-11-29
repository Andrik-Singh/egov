import { beforeEach, describe, expect, it, vi } from "vitest";
import { redirect } from "next/navigation";
import { db } from "../db";
import { auth } from "./auth";
import {
  getSession,
  getRoles,
  getYourRoles,
  getDistrictScope,
  getYourDistrict,
  requireRole,
  requireAdmin,
  requireDistrictScope,
  authorizeRoles,
  pathForRoles,
  getRedirectPath,
} from "./session";

// Paths are relative to THIS file (src/lib/auth/) and must resolve to the
// same modules that session.ts imports.
vi.mock("../db", () => ({
  db: { select: vi.fn() },
}));

vi.mock("./auth", () => ({
  auth: { api: { getSession: vi.fn() } },
}));

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers()),
}));

// The real redirect() throws a special NEXT_REDIRECT error. Mock it so it
// throws a readable error that includes the target path.
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string): never => {
    throw new Error(`REDIRECT:${path}`);
  }),
}));

// React's cache() memoizes per request; make it a pass-through in tests.
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return { ...actual, cache: <T extends (...args: any[]) => any>(fn: T) => fn };
});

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
    // mockReset also clears queued mockReturnValueOnce values between tests.
    vi.mocked(db.select).mockReset();
    vi.mocked(auth.api.getSession).mockReset();
    vi.mocked(redirect).mockClear();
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

  describe("requireRole", () => {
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

      await expect(requireRole("scientist")).rejects.toThrow("REDIRECT:/login");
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

      await expect(requireRole("admin")).rejects.toThrow("REDIRECT:/forbidden");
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

  describe("authorizeRoles", () => {
    it("returns 401 when not signed in", async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue(null as any);

      await expect(authorizeRoles("admin")).resolves.toEqual({
        authorized: false,
        status: 401,
      });
      expect(db.select).not.toHaveBeenCalled();
    });

    it("returns 403 when the user lacks the role", async () => {
      vi.mocked(db.select).mockReturnValue(rolesQuery(["farmer"]) as any);

      await expect(authorizeRoles("admin")).resolves.toEqual({
        authorized: false,
        status: 403,
      });
    });

    it("returns the user and roles when authorized", async () => {
      vi.mocked(db.select).mockReturnValue(
        rolesQuery(["lab", "scientist"]) as any,
      );

      await expect(authorizeRoles("lab")).resolves.toEqual({
        authorized: true,
        user: { id: mockUserId },
        roles: ["lab", "scientist"],
      });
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

  describe("getYourDistrict", () => {
    it("returns the signed-in user's district", async () => {
      vi.mocked(db.select).mockReturnValue(
        districtQuery([{ districtId: 7 }]) as any,
      );

      await expect(getYourDistrict()).resolves.toBe(7);
    });

    it("throws UNAUTHORIZED when there is no session", async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue(null as any);

      await expect(getYourDistrict()).rejects.toThrow("UNAUTHORIZED");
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

  describe("pathForRoles", () => {
    it.each([
      [["admin"], "/admin"],
      [["scientist"], "/scientist"],
      [["lab"], "/lab"],
      [["office"], "/office"],
      [["farmer"], "/farmer"], // change to "/my" if that is your real route
      [[], "/"],
    ] as const)("maps %j to %s", (roles, expected) => {
      expect(pathForRoles([...roles])).toBe(expected);
    });

    it("prefers the highest-priority role when the user has several", () => {
      expect(pathForRoles(["farmer", "office", "admin"])).toBe("/admin");
      expect(pathForRoles(["farmer", "lab"])).toBe("/lab");
    });
  });

  describe("getRedirectPath", () => {
    it("returns the path for the signed-in user's highest-priority role", async () => {
      vi.mocked(db.select).mockReturnValue(
        rolesQuery(["farmer", "scientist"]) as any,
      );

      await expect(getRedirectPath()).resolves.toBe("/scientist");
    });

    it("redirects to /login when there is no session", async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue(null as any);

      await expect(getRedirectPath()).rejects.toThrow("REDIRECT:/login");
    });
  });
});
