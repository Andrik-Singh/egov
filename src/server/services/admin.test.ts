import { describe, expect, it, vi, beforeEach } from "vitest";
import { db } from "@/lib/db";
import * as adminService from "./admin";
import * as authService from "./auth";
import { requireRole } from "@/lib/session";

// Mock the database
vi.mock("@/lib/db", () => ({
  db: {
    select: vi.fn(),
    from: vi.fn(),
    where: vi.fn(),
    limit: vi.fn(),
    leftJoin: vi.fn(),
    orderBy: vi.fn(),
    offset: vi.fn(),
    insert: vi.fn(),
    values: vi.fn(),
    returning: vi.fn(),
    update: vi.fn(),
    set: vi.fn(),
    onConflictDoNothing: vi.fn(),
    delete: vi.fn(),
  },
}));

// Mock session helpers
vi.mock("@/lib/session", () => ({
  getRoles: vi.fn(),
  requireRole: vi.fn(),
  requireDistrictScope: vi.fn(),
  getDistrictScope: vi.fn(),
}));

// Mock Better Auth before importing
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

import { auth } from "@/lib/auth";

describe("Admin Service - Business Rules", () => {
  const mockAdminId = "admin-user-1";
  const mockNonAdminId = "farmer-user-1";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("listStaff", () => {
    it("rejects non-admin users", async () => {
      (requireRole as any).mockRejectedValue(new Error("FORBIDDEN"));

      await expect(adminService.listStaff(mockNonAdminId, {})).rejects.toThrow(
        "FORBIDDEN",
      );
    });

    it("allows admin users", async () => {
      (requireRole as any).mockResolvedValue(["admin"]);

      // Mock count query
      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([{ count: 0 }]),
          }),
        }),
      });

      // Mock users query (empty)
      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockReturnValue({
              limit: vi.fn().mockReturnValue({
                offset: vi.fn().mockResolvedValue([]),
              }),
            }),
          }),
        }),
      });

      const result = await adminService.listStaff(mockAdminId, {});
      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe("createStaff", () => {
    it("rejects non-admin users", async () => {
      (requireRole as any).mockRejectedValue(new Error("FORBIDDEN"));

      await expect(
        adminService.createStaff({
          email: "test@example.com",
          name: "Test Staff",
          password: "password123",
          role: "office",
          grantedBy: mockNonAdminId,
        }),
      ).rejects.toThrow("FORBIDDEN");
    });

    it("creates staff user with Better Auth admin API", async () => {
      (requireRole as any).mockResolvedValue(["admin"]);

      // Mock the admin API on the mock object
      (auth.api as any).admin.createUser = vi.fn().mockResolvedValue({
        user: { id: "new-user-id" },
      });

      // Mock staffProfiles insert
      (db.insert as any).mockReturnValueOnce({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([{}]),
        }),
      });

      // Mock userRoles insert
      (db.insert as any).mockReturnValueOnce({
        values: vi.fn().mockReturnValue({
          onConflictDoNothing: vi.fn().mockResolvedValue([]),
        }),
      });

      const result = await adminService.createStaff({
        email: "test@example.com",
        name: "Test Staff",
        password: "password123",
        role: "office",
        districtId: 5,
        grantedBy: mockAdminId,
      });

      expect(result.userId).toBe("new-user-id");
      expect((auth.api as any).admin.createUser).toHaveBeenCalledWith({
        body: {
          email: "test@example.com",
          password: "password123",
          name: "Test Staff",
          data: { mustChangePassword: true, role: "office" },
        },
      });
    });
  });

  describe("updateStaff", () => {
    it("rejects non-admin users", async () => {
      (requireRole as any).mockRejectedValue(new Error("FORBIDDEN"));

      await expect(
        adminService.updateStaff({
          requesterId: mockNonAdminId,
          userId: "target-user",
          role: "lab",
        }),
      ).rejects.toThrow("FORBIDDEN");
    });

    it("updates role and profile for admin", async () => {
      (requireRole as any).mockResolvedValue(["admin"]);

      // Mock delete old roles
      (db.delete as any).mockReturnValue({
        where: vi.fn().mockResolvedValue([]),
      });

      // Mock insert new role
      (db.insert as any).mockReturnValue({
        values: vi.fn().mockReturnValue({
          onConflictDoNothing: vi.fn().mockResolvedValue([]),
        }),
      });

      // Mock update profile
      (db.update as any).mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([]),
        }),
      });

      await adminService.updateStaff({
        requesterId: mockAdminId,
        userId: "target-user",
        role: "lab",
        districtId: 3,
      });

      expect(db.delete).toHaveBeenCalled();
      expect(db.insert).toHaveBeenCalled();
      expect(db.update).toHaveBeenCalled();
    });
  });

  describe("deactivateStaff", () => {
    it("rejects non-admin users", async () => {
      (requireRole as any).mockRejectedValue(new Error("FORBIDDEN"));

      await expect(
        adminService.deactivateStaff(mockNonAdminId, "target-user"),
      ).rejects.toThrow("FORBIDDEN");
    });

    it("calls banUser for admin", async () => {
      (requireRole as any).mockResolvedValue(["admin"]);
      (auth.api as any).admin.banUser = vi.fn();

      await adminService.deactivateStaff(mockAdminId, "target-user");

      expect((auth.api as any).admin.banUser).toHaveBeenCalledWith({
        body: { userId: "target-user" },
      });
    });
  });

  describe("reactivateStaff", () => {
    it("rejects non-admin users", async () => {
      (requireRole as any).mockRejectedValue(new Error("FORBIDDEN"));

      await expect(
        adminService.reactivateStaff(mockNonAdminId, "target-user"),
      ).rejects.toThrow("FORBIDDEN");
    });

    it("calls unbanUser for admin", async () => {
      (requireRole as any).mockResolvedValue(["admin"]);
      (auth.api as any).admin.unbanUser = vi.fn();

      await adminService.reactivateStaff(mockAdminId, "target-user");

      expect((auth.api as any).admin.unbanUser).toHaveBeenCalledWith({
        body: { userId: "target-user" },
      });
    });
  });

  describe("completeFarmerProfile (via auth service)", () => {
    it("rejects if user already has farmer profile", async () => {
      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([{ id: 1 }]),
          }),
        }),
      });

      await expect(
        authService.completeFarmerProfile("user-id", {
          fullName: "Test Farmer",
          districtId: 1,
        }),
      ).rejects.toThrow("FARMER_ALREADY_LINKED");
    });

    it("rejects if user has no phone number", async () => {
      (db.select as any)
        .mockReturnValueOnce({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([]),
            }),
          }),
        })
        .mockReturnValueOnce({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([{ phoneNumber: null }]),
            }),
          }),
        });

      await expect(
        authService.completeFarmerProfile("user-id", {
          fullName: "Test Farmer",
          districtId: 1,
        }),
      ).rejects.toThrow("USER_PHONE_NOT_FOUND");
    });

    it("creates farmer profile and grants role", async () => {
      (db.select as any)
        .mockReturnValueOnce({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([]),
            }),
          }),
        })
        .mockReturnValueOnce({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              limit: vi
                .fn()
                .mockResolvedValue([{ phoneNumber: "+977981234567" }]),
            }),
          }),
        });
      (db.insert as any)
        .mockReturnValueOnce({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([{ farmerId: 42 }]),
          }),
        })
        .mockReturnValueOnce({
          values: vi.fn().mockReturnValue({
            onConflictDoNothing: vi.fn().mockResolvedValue([]),
          }),
        });

      const result = await authService.completeFarmerProfile("user-id", {
        fullName: "Test Farmer",
        districtId: 1,
        municipalityId: 10,
        wardNo: 5,
      });

      expect(result.farmerId).toBe(42);
      expect(db.insert).toHaveBeenCalledTimes(2); // farmers + userRoles
    });
  });

  describe("Reference data creation", () => {
    it("createDistrict rejects non-admin", async () => {
      (requireRole as any).mockRejectedValue(new Error("FORBIDDEN"));

      await expect(
        adminService.createDistrict({
          requesterId: mockNonAdminId,
          nameEn: "Test",
          province: "Bagmati",
        }),
      ).rejects.toThrow("FORBIDDEN");
    });

    it("createMunicipality rejects non-admin", async () => {
      (requireRole as any).mockRejectedValue(new Error("FORBIDDEN"));

      await expect(
        adminService.createMunicipality({
          requesterId: mockNonAdminId,
          districtId: 1,
          nameEn: "Test",
          type: "municipality",
        }),
      ).rejects.toThrow("FORBIDDEN");
    });

    it("createCrop rejects non-admin", async () => {
      (requireRole as any).mockRejectedValue(new Error("FORBIDDEN"));

      await expect(
        adminService.createCrop({
          requesterId: mockNonAdminId,
          nameEn: "Test Crop",
        }),
      ).rejects.toThrow("FORBIDDEN");
    });

    it("createDisease rejects non-admin", async () => {
      (requireRole as any).mockRejectedValue(new Error("FORBIDDEN"));

      await expect(
        adminService.createDisease({
          requesterId: mockNonAdminId,
          nameEn: "Test Disease",
        }),
      ).rejects.toThrow("FORBIDDEN");
    });

    it("createOffice rejects non-admin", async () => {
      (requireRole as any).mockRejectedValue(new Error("FORBIDDEN"));

      await expect(
        adminService.createOffice({
          requesterId: mockNonAdminId,
          name: "Test Office",
          level: "district",
          districtId: 1,
        }),
      ).rejects.toThrow("FORBIDDEN");
    });
  });
});
