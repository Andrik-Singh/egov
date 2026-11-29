import { describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import * as farmerService from "./farmer";
import { getRoles, requireDistrictScope } from "@/lib/auth/session";

// Mock the database - following the pattern in session.test.ts
vi.mock("@/lib/db", () => ({
  db: {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    leftJoin: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    offset: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    returning: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    onConflictDoNothing: vi.fn().mockReturnThis(),
  },
}));

vi.mock("@/lib/auth/session", () => ({
  getRoles: vi.fn(),
  getYourRoles: vi.fn(),
  getSession: vi.fn(),
  requireDistrictScope: vi.fn(),
  getDistrictScope: vi.fn(),
}));

describe("Farmer Service - Business Rules", () => {
  const mockOfficeUserId = "office-user-1";
  const mockFarmerUserId = "farmer-user-1";
  const mockDistrictId = 5;
  const mockOtherDistrictId = 3;

  const validFarmerData = {
    fullName: "Test Farmer",
    phone: "+977981234567",
    districtId: mockDistrictId,
    municipalityId: 10,
    wardNo: 5,
    language: "ne" as const,
    smsOptIn: true,
    registeredBy: mockOfficeUserId,
  };

  describe("FR-01.2: Unique Phone Number per Account", () => {
    it("rejects registration with duplicate phone number", async () => {
      (getRoles as any).mockResolvedValue(["office"]);

      // Phone check: phone EXISTS
      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([{ id: 1 }]),
          }),
        }),
      });

      await expect(
        farmerService.registerFarmer(validFarmerData),
      ).rejects.toThrow("PHONE_EXISTS");
    });

    it("allows registration with new unique phone number", async () => {
      (getRoles as any).mockResolvedValue(["office"]);

      // Phone check: phone does NOT exist
      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      // Staff profile check: office has district scope
      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([{ districtId: mockDistrictId }]),
          }),
        }),
      });

      // Insert
      (db.insert as any).mockReturnValueOnce({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([{ farmerId: 1 }]),
        }),
      });

      const result = await farmerService.registerFarmer(validFarmerData);
      expect(result.farmerId).toBe(1);
    });
  });

  describe("BR-04: District Scoping for OFFICE Users", () => {
    it("rejects office registration of farmer in different district", async () => {
      (getRoles as any).mockResolvedValue(["office"]);

      // Phone check: phone does NOT exist
      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      // Staff profile check: office is in district 3, trying to register in district 5
      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi
              .fn()
              .mockResolvedValue([{ districtId: mockOtherDistrictId }]),
          }),
        }),
      });

      await expect(
        farmerService.registerFarmer(validFarmerData),
      ).rejects.toThrow("FORBIDDEN_DISTRICT");
    });

    it("rejects office user with no district scope", async () => {
      (getRoles as any).mockResolvedValue(["office"]);

      // Phone check: phone does NOT exist
      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      // Staff profile check: office has NO district scope
      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([{ districtId: null }]),
          }),
        }),
      });

      await expect(
        farmerService.registerFarmer(validFarmerData),
      ).rejects.toThrow("FORBIDDEN_DISTRICT");
    });

    it("allows office to register farmer in own district", async () => {
      (getRoles as any).mockResolvedValue(["office"]);

      // Phone check: phone does NOT exist
      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      // Staff profile check: office in correct district
      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([{ districtId: mockDistrictId }]),
          }),
        }),
      });

      // Insert
      (db.insert as any).mockReturnValueOnce({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([{ farmerId: 1 }]),
        }),
      });

      const result = await farmerService.registerFarmer(validFarmerData);
      expect(result.farmerId).toBe(1);
    });
  });

  describe("BR-06: Farmer Registration Without Login", () => {
    it("creates farmer with userId = null for office registration", async () => {
      (getRoles as any).mockResolvedValue(["office"]);

      // Phone check: phone does NOT exist
      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      // Staff profile check
      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([{ districtId: mockDistrictId }]),
          }),
        }),
      });

      let capturedValues: any = null;
      (db.insert as any).mockReturnValueOnce({
        values: vi.fn((vals) => {
          capturedValues = vals;
          return {
            returning: vi.fn().mockResolvedValue([{ farmerId: 1 }]),
          };
        }),
      });

      await farmerService.registerFarmer(validFarmerData);

      // Verify that userId is NOT set (remains null for office-registered farmers)
      expect(capturedValues).toBeTruthy();
      expect(capturedValues.user_id).toBeUndefined();
    });
  });

  describe("Role-based Authorization", () => {
    it("rejects farmer from registering farmers", async () => {
      (getRoles as any).mockResolvedValue(["farmer"]);

      // Phone check: phone does NOT exist
      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      await expect(
        farmerService.registerFarmer(validFarmerData),
      ).rejects.toThrow("FORBIDDEN");
    });

    it("rejects scientist from registering farmers", async () => {
      (getRoles as any).mockResolvedValue(["scientist"]);

      // Phone check: phone does NOT exist
      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      await expect(
        farmerService.registerFarmer(validFarmerData),
      ).rejects.toThrow("FORBIDDEN");
    });
  });
});
