
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "./db";
import { auth } from "./auth";
import {
  getRoles,
  getDistrictScope,
  requireAuthAndRoles,
  requireDistrictScope,
  getSession,
} from "./session";

// Mock dependencies
vi.mock("./db", () => ({
  db: {
    select: vi.fn(),
  },
}));

vi.mock("./auth", () => ({
  auth: {
    api: {
      getSession: vi.fn(),
    },
  },
}));

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
}));

describe("Session Helpers", () => {
  const mockUserId = "test-user-id";

  beforeEach(() => {
    vi.clearAllMocks();

    // Clear React cache between tests by resetting mocks.
    vi.mocked(auth.api.getSession).mockResolvedValue({
      user: { id: mockUserId },
    } as any);
  });

  describe("getSession", () => {
    it("returns the current session", async () => {
      const mockSession = {
        user: { id: mockUserId },
      };

      vi.mocked(auth.api.getSession).mockResolvedValue(
        mockSession as any,
      );

      // Note: React cache may retain results within a test environment.
      const session = await getSession();

      expect(session).toEqual(mockSession);
    });
  });

  describe("getRoles", () => {
    it("returns user roles from database", async () => {
      vi.mocked(db.select).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([
            { role: "farmer" },
            { role: "office" },
          ]),
        }),
      } as any);

      const roles = await getRoles(mockUserId);

      expect(roles).toEqual(["farmer", "office"]);
    });

    it("returns empty array for user with no roles", async () => {
      vi.mocked(db.select).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([]),
        }),
      } as any);

      const roles = await getRoles(mockUserId);

      expect(roles).toEqual([]);
    });
  });

  describe("requireAuthAndRoles", () => {
    it("resolves when user has the required role", async () => {
      vi.mocked(db.select).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([
            { role: "scientist" },
          ]),
        }),
      } as any);

      await expect(
        requireAuthAndRoles("scientist"),
      ).resolves.toBe(true);
    });

    it("throws UNAUTHORIZED when user is not authenticated", async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue(null as any);

      await expect(
        requireAuthAndRoles("scientist"),
      ).rejects.toThrow("UNAUTHORIZED");
    });

    it("throws FORBIDDEN when user lacks the required role", async () => {
      vi.mocked(db.select).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([
            { role: "farmer" },
          ]),
        }),
      } as any);

      await expect(
        requireAuthAndRoles("scientist"),
      ).rejects.toThrow("FORBIDDEN");
    });

    it("throws FORBIDDEN when user has no roles", async () => {
      vi.mocked(db.select).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([]),
        }),
      } as any);

      await expect(
        requireAuthAndRoles("admin"),
      ).rejects.toThrow("FORBIDDEN");
    });
  });

  describe("getDistrictScope", () => {
    it("returns district ID for office staff", async () => {
      vi.mocked(db.select).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([
              { districtId: 5 },
            ]),
          }),
        }),
      } as any);

      const district = await getDistrictScope(mockUserId);

      expect(district).toBe(5);
    });

    it("returns null for users without staff profile", async () => {
      vi.mocked(db.select).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      } as any);

      const district = await getDistrictScope(mockUserId);

      expect(district).toBeNull();
    });
  });

  describe("requireDistrictScope", () => {
    it("allows office staff in their own district", async () => {
      vi.mocked(db.select)
        .mockReturnValueOnce({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue([
              { role: "office" },
            ]),
          }),
        } as any)
        .mockReturnValueOnce({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                { districtId: 5 },
              ]),
            }),
          }),
        } as any);

      await expect(
        requireDistrictScope(mockUserId, 5),
      ).resolves.toBeUndefined();
    });

    it("throws FORBIDDEN_DISTRICT when office staff accesses another district", async () => {
      vi.mocked(db.select)
        .mockReturnValueOnce({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue([
              { role: "office" },
            ]),
          }),
        } as any)
        .mockReturnValueOnce({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                { districtId: 5 },
              ]),
            }),
          }),
        } as any);

      await expect(
        requireDistrictScope(mockUserId, 3),
      ).rejects.toThrow("FORBIDDEN_DISTRICT");
    });

    it("throws FORBIDDEN_DISTRICT when office staff has no district profile", async () => {
      vi.mocked(db.select)
        .mockReturnValueOnce({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue([
              { role: "office" },
            ]),
          }),
        } as any)
        .mockReturnValueOnce({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([]),
            }),
          }),
        } as any);

      await expect(
        requireDistrictScope(mockUserId, 5),
      ).rejects.toThrow("FORBIDDEN_DISTRICT");
    });

    it("allows non-office roles to bypass district check", async () => {
      vi.mocked(db.select).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([
            { role: "scientist" },
          ]),
        }),
      } as any);

      await expect(
        requireDistrictScope(mockUserId, 999),
      ).resolves.toBeUndefined();
    });
  });
});
