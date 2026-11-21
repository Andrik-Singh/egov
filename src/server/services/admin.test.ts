import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { requireAdmin, requireAuthAndRoles } from "@/lib/session";
import {
  listStaff,
  createStaff,
  updateStaff,
  deactivateStaff,
  reactivateStaff,
  resetStaffPassword,
  createDistrict,
  createMunicipality,
  createCrop,
  createDisease,
  createOffice,
} from "./admin";

vi.mock("@/lib/db", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("@/lib/session", () => ({
  requireAdmin: vi.fn(),
  requireAuthAndRoles: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      admin: {
        createUser: vi.fn(),
        banUser: vi.fn(),
        unbanUser: vi.fn(),
        setUserPassword: vi.fn(),
      },
    },
  },
}));

const mockDb = vi.mocked(db);
const mockRequireAdmin = vi.mocked(requireAdmin);
const mockRequireAuthAndRoles = vi.mocked(requireAuthAndRoles);
const mockAdminApi = (auth.api as any).admin;

/**
 * Builds a drizzle-style chain that resolves at the last method.
 * e.g. chain(["from", "where"], rows) => { from: () => ({ where: () => Promise<rows> }) }
 */
function chain(methods: string[], result: unknown) {
  const reversed = [...methods].reverse();
  let node: any = { [reversed[0]]: vi.fn().mockResolvedValue(result) };
  for (const method of reversed.slice(1)) {
    node = { [method]: vi.fn().mockReturnValue(node) };
  }
  return node as never;
}

describe("Admin service", () => {
  const adminId = "admin-user-1";
  const targetUserId = "target-user-1";

  beforeEach(() => {
    vi.clearAllMocks();

    mockRequireAdmin.mockResolvedValue(undefined);
    mockRequireAuthAndRoles.mockResolvedValue({
      user: { id: adminId },
      roles: ["admin"],
    });
  });

  describe("listStaff", () => {
    it("rejects users without the admin role", async () => {
      mockRequireAuthAndRoles.mockRejectedValueOnce(new Error("FORBIDDEN"));

      await expect(listStaff(adminId)).rejects.toThrow("FORBIDDEN");

      expect(mockRequireAuthAndRoles).toHaveBeenCalledWith("admin");
      expect(mockDb.select).not.toHaveBeenCalled();
    });

    it("returns an empty paginated result when no users exist", async () => {
      mockDb.select
        .mockReturnValueOnce(chain(["from", "where"], [{ count: 0 }]))
        .mockReturnValueOnce(
          chain(["from", "where", "orderBy", "limit", "offset"], []),
        );

      const result = await listStaff(adminId);

      expect(result).toEqual({
        data: [],
        page: 1,
        pageSize: 20,
        total: 0,
        totalPages: 0,
      });
      expect(mockRequireAuthAndRoles).toHaveBeenCalledWith("admin");
    });

    it("returns users with their roles and staff profiles", async () => {
      const users = [
        {
          userId: targetUserId,
          name: "Test Staff",
          email: "staff@example.com",
          image: null,
          phoneNumber: "9812345678",
          phoneNumberVerified: true,
          createdAt: new Date("2026-01-01"),
        },
      ];

      mockDb.select
        // Count query
        .mockReturnValueOnce(chain(["from", "where"], [{ count: 1 }]))
        // Users query
        .mockReturnValueOnce(
          chain(["from", "where", "orderBy", "limit", "offset"], users),
        )
        // Roles query
        .mockReturnValueOnce(
          chain(
            ["from", "where"],
            [
              { userId: targetUserId, role: "office" },
              { userId: targetUserId, role: "scientist" },
            ],
          ),
        )
        // Staff profiles query
        .mockReturnValueOnce(
          chain(
            ["from", "leftJoin", "leftJoin", "where"],
            [
              {
                userId: targetUserId,
                officeId: 2,
                districtId: 5,
                officeName: "District Agriculture Office",
                districtNameEn: "Lalitpur",
                districtNameNe: "ललितपुर",
              },
            ],
          ),
        );

      const result = await listStaff(adminId);

      expect(result.data).toHaveLength(1);
      expect(result.data[0]).toMatchObject({
        userId: targetUserId,
        name: "Test Staff",
        roles: ["office", "scientist"],
        officeId: 2,
        officeName: "District Agriculture Office",
        districtId: 5,
        districtNameEn: "Lalitpur",
        districtNameNe: "ललितपुर",
      });
      expect(result.total).toBe(1);
      expect(result.totalPages).toBe(1);
    });
  });

  describe("createStaff", () => {
    const staffData = {
      email: "staff@example.com",
      name: "Test Staff",
      password: "password123",
      role: "office" as const,
      districtId: 5,
      officeId: 2,
      designation: "Officer",
    };

    it("rejects non-admin users", async () => {
      mockRequireAuthAndRoles.mockRejectedValueOnce(new Error("FORBIDDEN"));

      await expect(createStaff(staffData)).rejects.toThrow("FORBIDDEN");

      expect(mockDb.insert).not.toHaveBeenCalled();
      expect(mockAdminApi.createUser).not.toHaveBeenCalled();
    });

    it("creates a Better Auth user, staff profile, and role", async () => {
      mockAdminApi.createUser.mockResolvedValue({
        user: { id: "new-user-id" },
      });

      mockDb.insert
        // Staff profile
        .mockReturnValueOnce({
          values: vi.fn().mockResolvedValue([]),
        } as never)
        // User role
        .mockReturnValueOnce({
          values: vi.fn().mockReturnValue({
            onConflictDoNothing: vi.fn().mockResolvedValue([]),
          }),
        } as never);

      const result = await createStaff(staffData);

      expect(result).toEqual({ userId: "new-user-id" });
      expect(mockAdminApi.createUser).toHaveBeenCalledWith({
        body: {
          email: staffData.email,
          password: staffData.password,
          name: staffData.name,
          data: { mustChangePassword: true, role: "office" },
        },
      });
      expect(mockDb.insert).toHaveBeenCalledTimes(2);
      expect(mockRequireAuthAndRoles).toHaveBeenCalledWith("admin");
    });
  });

  describe("updateStaff", () => {
    beforeEach(() => {
      mockDb.delete.mockReturnValue(chain(["where"], []));
      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          onConflictDoNothing: vi.fn().mockResolvedValue([]),
        }),
      } as never);
      mockDb.update.mockReturnValue(chain(["set", "where"], []));
    });

    it("rejects non-admin users", async () => {
      mockRequireAuthAndRoles.mockRejectedValueOnce(new Error("FORBIDDEN"));

      await expect(
        updateStaff({
          requesterId: "non-admin",
          userId: targetUserId,
          role: "lab",
        }),
      ).rejects.toThrow("FORBIDDEN");

      expect(mockDb.delete).not.toHaveBeenCalled();
      expect(mockDb.insert).not.toHaveBeenCalled();
      expect(mockDb.update).not.toHaveBeenCalled();
    });

    it("updates the user's role and profile", async () => {
      await updateStaff({
        requesterId: adminId,
        userId: targetUserId,
        role: "lab",
        districtId: 3,
        officeId: 4,
        designation: "Lab Technician",
      });

      expect(mockDb.delete).toHaveBeenCalled();
      expect(mockDb.insert).toHaveBeenCalled();
      expect(mockDb.update).toHaveBeenCalled();
    });

    it("does not update the profile when no profile fields are provided", async () => {
      await updateStaff({
        requesterId: adminId,
        userId: targetUserId,
        role: "lab",
      });

      expect(mockDb.delete).toHaveBeenCalled();
      expect(mockDb.insert).toHaveBeenCalled();
      expect(mockDb.update).not.toHaveBeenCalled();
    });
  });

  describe("deactivateStaff", () => {
    it("rejects non-admin users", async () => {
      mockRequireAdmin.mockRejectedValueOnce(new Error("FORBIDDEN"));

      await expect(deactivateStaff(adminId, targetUserId)).rejects.toThrow(
        "FORBIDDEN",
      );
      expect(mockAdminApi.banUser).not.toHaveBeenCalled();
    });

    it("bans the target user for an admin", async () => {
      mockAdminApi.banUser.mockResolvedValue({});

      await deactivateStaff(adminId, targetUserId);

      expect(mockAdminApi.banUser).toHaveBeenCalledWith({
        body: { userId: targetUserId },
      });
    });
  });

  describe("reactivateStaff", () => {
    it("rejects non-admin users", async () => {
      mockRequireAdmin.mockRejectedValueOnce(new Error("FORBIDDEN"));

      await expect(reactivateStaff(adminId, targetUserId)).rejects.toThrow(
        "FORBIDDEN",
      );
      expect(mockAdminApi.unbanUser).not.toHaveBeenCalled();
    });

    it("unbans the target user for an admin", async () => {
      mockAdminApi.unbanUser.mockResolvedValue({});

      await reactivateStaff(adminId, targetUserId);

      expect(mockAdminApi.unbanUser).toHaveBeenCalledWith({
        body: { userId: targetUserId },
      });
    });
  });

  describe("resetStaffPassword", () => {
    it("rejects non-admin users", async () => {
      mockRequireAdmin.mockRejectedValueOnce(new Error("FORBIDDEN"));

      await expect(
        resetStaffPassword(adminId, targetUserId, "newPassword123"),
      ).rejects.toThrow("FORBIDDEN");
      expect(mockAdminApi.setUserPassword).not.toHaveBeenCalled();
    });

    it("resets the target user's password for an admin", async () => {
      mockAdminApi.setUserPassword.mockResolvedValue({});

      await resetStaffPassword(adminId, targetUserId, "newPassword123");

      expect(mockAdminApi.setUserPassword).toHaveBeenCalledWith({
        body: { userId: targetUserId, password: "newPassword123" },
      });
    });
  });

  describe("Reference data creation", () => {
    // Returned row includes every key the services might read, so the mock
    // works whether a service reads `id` or a named column alias.
    const insertedRow = {
      id: 1,
      districtId: 1,
      municipalityId: 1,
      cropId: 1,
      diseaseId: 1,
      officeId: 1,
    };

    beforeEach(() => {
      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([insertedRow]),
        }),
      } as never);
    });

    const operations = {
      createDistrict: () =>
        createDistrict({
          requesterId: adminId,
          nameEn: "Lalitpur",
          province: "Bagmati",
        }),
      createMunicipality: () =>
        createMunicipality({
          requesterId: adminId,
          districtId: 1,
          nameEn: "Godawari",
          type: "municipality",
        }),
      createCrop: () => createCrop({ requesterId: adminId, nameEn: "Rice" }),
      createDisease: () =>
        createDisease({ requesterId: adminId, nameEn: "Leaf Blight" }),
      createOffice: () =>
        createOffice({
          requesterId: adminId,
          name: "District Agriculture Office",
          level: "district",
          districtId: 1,
        }),
    };

    it.each(
      Object.entries(operations),
    )("%s rejects non-admin users", async (_name, operation) => {
      mockRequireAdmin.mockRejectedValueOnce(new Error("FORBIDDEN"));

      await expect(operation()).rejects.toThrow("FORBIDDEN");
      expect(mockDb.insert).not.toHaveBeenCalled();
    });

    it.each([
      ["createDistrict", { districtId: 1 }],
      ["createMunicipality", { municipalityId: 1 }],
      ["createCrop", { cropId: 1 }],
      ["createDisease", { diseaseId: 1 }],
      ["createOffice", { officeId: 1 }],
    ] as const)("%s returns the new record's ID", async (name, expected) => {
      const result = await operations[name]();

      expect(result).toEqual(expected);
      expect(mockRequireAdmin).toHaveBeenCalled();
      expect(mockDb.insert).toHaveBeenCalledTimes(1);
    });
  });
});
