import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  registerFarmer,
  listFarmers,
  getFarmer,
  updateFarmer,
  linkUserToFarmer,
  listDistricts,
  listMunicipalities,
  listOffices,
  getMyProfile,
  updateMyProfile,
} from "./farmer";

// Mock fetch globally
global.fetch = vi.fn();

describe("Farmer Service", () => {
  const mockFetch = vi.mocked(fetch);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("API Response Handling", () => {
    it("extracts data from successful response", async () => {
      const mockResponse = {
        data: {
          farmerId: 123,
          fullName: "Test Farmer",
          phone: "+977981234567",
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await getFarmer(123);
      expect(result).toEqual(mockResponse.data);
    });

    it("throws error with status and error details on API failure", async () => {
      const mockErrorResponse = {
        error: {
          code: "CONFLICT",
          message: "Phone number already registered",
          fields: { phone: ["This phone number is already registered"] },
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 409,
        json: async () => mockErrorResponse,
      } as Response);

      await expect(
        registerFarmer({
          fullName: "Test",
          phone: "+977981111111",
          districtId: 5,
        }),
      ).rejects.toMatchObject(
        expect.objectContaining({
          message: "Phone number already registered",
          status: 409,
        }),
      );
    });

    it("extracts paginated fields from list response", async () => {
      const mockResponse = {
        data: [
          { farmerId: 1, fullName: "Farmer 1" },
          { farmerId: 2, fullName: "Farmer 2" },
        ],
        page: 1,
        pageSize: 20,
        total: 2,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await listFarmers();
      expect(result.data).toHaveLength(2);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);
      expect(result.total).toBe(2);
    });
  });

  describe("registerFarmer", () => {
    it("sends correct payload for registration", async () => {
      const mockResponse = { data: { farmerId: 123 } };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const data = {
        fullName: "Test Farmer",
        phone: "+977981234567",
        districtId: 5,
        municipalityId: 10,
        wardNo: 3,
        language: "ne" as const,
        smsOptIn: true,
      };

      const result = await registerFarmer(data);

      expect(mockFetch).toHaveBeenCalledWith(
        "/api/farmers",
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }),
      );
      expect(result.farmerId).toBe(123);
    });

    it("returns 409 PHONE_EXISTS error for duplicate phone", async () => {
      const mockErrorResponse = {
        error: {
          code: "CONFLICT",
          message: "Phone number already registered",
          fields: { phone: ["This phone number is already registered"] },
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 409,
        json: async () => mockErrorResponse,
      } as Response);

      await expect(
        registerFarmer({
          fullName: "Test",
          phone: "+977981111111",
          districtId: 5,
        }),
      ).rejects.toMatchObject({
        status: 409,
        error: expect.objectContaining({
          error: expect.objectContaining({
            code: "CONFLICT",
            fields: { phone: ["This phone number is already registered"] },
          }),
        }),
      });
    });

    it("returns 403 FORBIDDEN_DISTRICT error when office acts outside district", async () => {
      const mockErrorResponse = {
        error: {
          code: "FORBIDDEN_DISTRICT",
          message: "Access forbidden: not in your district",
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => mockErrorResponse,
      } as Response);

      await expect(
        registerFarmer({
          fullName: "Test",
          phone: "+977981111111",
          districtId: 99,
        }),
      ).rejects.toMatchObject({
        status: 403,
        error: expect.objectContaining({
          error: expect.objectContaining({
            code: "FORBIDDEN_DISTRICT",
          }),
        }),
      });
    });

    it("returns 403 FORBIDDEN error for non-office users", async () => {
      const mockErrorResponse = {
        error: {
          code: "FORBIDDEN",
          message: "Access forbidden",
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => mockErrorResponse,
      } as Response);

      await expect(
        registerFarmer({
          fullName: "Test",
          phone: "+977981111111",
          districtId: 5,
        }),
      ).rejects.toMatchObject({
        status: 403,
        error: expect.objectContaining({
          error: expect.objectContaining({
            code: "FORBIDDEN",
          }),
        }),
      });
    });
  });

  describe("getFarmer", () => {
    it("fetches farmer by ID", async () => {
      const mockResponse = {
        data: {
          farmerId: 123,
          fullName: "Test Farmer",
          phone: "+977981234567",
          districtId: 5,
          municipalityId: 10,
          wardNo: 3,
          language: "ne",
          smsOptIn: true,
          status: "active" as const,
          registeredBy: "user-abc",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await getFarmer(123);

      expect(mockFetch).toHaveBeenCalledWith(
        "/api/farmers/123",
        expect.objectContaining({
          credentials: "include",
        }),
      );
      expect(result?.farmerId).toBe(123);
    });

    it("returns null when farmer not found", async () => {
      const mockResponse = { data: null };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await getFarmer(99999);
      expect(result).toBeNull();
    });

    it("throws 403 FORBIDDEN for unauthorized access", async () => {
      const mockErrorResponse = {
        error: {
          code: "FORBIDDEN",
          message: "Access forbidden",
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => mockErrorResponse,
      } as Response);

      await expect(getFarmer(123)).rejects.toMatchObject({
        status: 403,
        error: expect.objectContaining({
          error: expect.objectContaining({ code: "FORBIDDEN" }),
        }),
      });
    });
  });

  describe("updateFarmer", () => {
    it("sends PATCH request with update data", async () => {
      const mockResponse = { data: { success: true } };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const updateData = {
        fullName: "Updated Name",
        wardNo: 4,
        smsOptIn: false,
      };

      await updateFarmer(123, updateData);

      expect(mockFetch).toHaveBeenCalledWith(
        "/api/farmers/123",
        expect.objectContaining({
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updateData),
        }),
      );
    });

    it("returns 409 PHONE_EXISTS when changing to existing phone", async () => {
      const mockErrorResponse = {
        error: {
          code: "CONFLICT",
          message: "Phone number already registered",
          fields: { phone: ["This phone number is already registered"] },
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 409,
        json: async () => mockErrorResponse,
      } as Response);

      await expect(
        updateFarmer(123, { phone: "+977981111111" }),
      ).rejects.toMatchObject({
        status: 409,
        error: expect.objectContaining({
          error: expect.objectContaining({
            fields: { phone: ["This phone number is already registered"] },
          }),
        }),
      });
    });

    it("returns 400 for invalid data (validation error)", async () => {
      const mockErrorResponse = {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request data",
          fields: {
            phone: [
              "Invalid Nepal mobile number (E.164 format: +9779XXXXXXXXX)",
            ],
          },
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => mockErrorResponse,
      } as Response);

      await expect(
        updateFarmer(123, { phone: "invalid-phone" }),
      ).rejects.toMatchObject({
        status: 400,
        error: expect.objectContaining({
          error: expect.objectContaining({ code: "VALIDATION_ERROR" }),
        }),
      });
    });
  });

  describe("linkUserToFarmer", () => {
    it("sends POST request with userId", async () => {
      const mockResponse = { data: { success: true } };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      await linkUserToFarmer(123, "user-xyz");

      expect(mockFetch).toHaveBeenCalledWith(
        "/api/farmers/123/link-user",
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: "user-xyz" }),
        }),
      );
    });
  });
});

describe("Reference Data Services", () => {
  const mockFetch = vi.mocked(fetch);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("listDistricts", () => {
    it("fetches all districts", async () => {
      const mockResponse = {
        data: [
          {
            id: 1,
            nameEn: "Kathmandu",
            nameNe: "काठमाडौं",
            province: "Bagmati",
          },
          { id: 2, nameEn: "Pokhara", nameNe: "पोखरा", province: "Gandaki" },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await listDistricts();

      expect(mockFetch).toHaveBeenCalledWith(
        "/api/reference/districts",
        expect.objectContaining({ credentials: "include" }),
      );
      expect(result).toHaveLength(2);
      expect(result[0].nameEn).toBe("Kathmandu");
    });
  });

  describe("listMunicipalities", () => {
    it("fetches municipalities for a district", async () => {
      const mockResponse = {
        data: [
          {
            id: 1,
            districtId: 5,
            nameEn: "Kathmandu Metropolitan",
            type: "metropolitan",
          },
          {
            id: 2,
            districtId: 5,
            nameEn: "Lalitpur Metropolitan",
            type: "sub_metropolitan",
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await listMunicipalities(5);

      expect(mockFetch).toHaveBeenCalledWith(
        "/api/reference/municipalities?districtId=5",
        expect.objectContaining({ credentials: "include" }),
      );
      expect(result).toHaveLength(2);
    });
  });

  describe("listOffices", () => {
    it("fetches all offices without district filter", async () => {
      const mockResponse = {
        data: [
          { id: 1, name: "NPPRC", level: "npprc", districtId: 5 },
          { id: 2, name: "District Office", level: "district", districtId: 5 },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await listOffices();

      expect(mockFetch).toHaveBeenCalledWith(
        "/api/reference/offices",
        expect.objectContaining({ credentials: "include" }),
      );
      expect(result).toHaveLength(2);
    });

    it("fetches offices filtered by district", async () => {
      const mockResponse = {
        data: [
          { id: 2, name: "District Office", level: "district", districtId: 3 },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await listOffices(3);

      expect(mockFetch).toHaveBeenCalledWith(
        "/api/reference/offices?districtId=3",
        expect.objectContaining({ credentials: "include" }),
      );
      expect(result).toHaveLength(1);
      expect(result[0].districtId).toBe(3);
    });
  });
});

describe("User Profile Services", () => {
  const mockFetch = vi.mocked(fetch);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getMyProfile", () => {
    it("fetches current user profile with farmer data", async () => {
      const mockResponse = {
        data: {
          user: {
            id: "user-123",
            name: "Test User",
            email: "test@example.com",
            image: null,
          },
          roles: ["farmer", "office"] as const,
          farmer: {
            farmerId: 456,
            fullName: "Test Farmer",
            phone: "+977981234567",
            districtId: 5,
            status: "active",
          },
          staff: {
            officeId: 10,
            districtId: 5,
            designation: "Officer",
          },
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await getMyProfile();

      expect(result.user.id).toBe("user-123");
      expect(result.roles).toContain("farmer");
      expect(result.roles).toContain("office");
      expect(result.farmer?.farmerId).toBe(456);
      expect(result.staff?.districtId).toBe(5);
    });

    it("returns profile with null farmer for office users without farmer profiles", async () => {
      const mockResponse = {
        data: {
          user: {
            id: "user-123",
            name: "Office Officer",
            email: "office@example.com",
            image: null,
          },
          roles: ["office"] as const,
          farmer: null,
          staff: {
            districtId: 7,
          },
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await getMyProfile();

      expect(result.roles).toEqual(["office"]);
      expect(result.farmer).toBeNull();
      expect(result.staff?.districtId).toBe(7);
    });
  });

  describe("updateMyProfile", () => {
    it("sends PATCH request to update profile", async () => {
      const mockResponse = { data: { success: true } };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      await updateMyProfile({
        name: "New Name",
        wardNo: 5,
        smsOptIn: false,
      });

      expect(mockFetch).toHaveBeenCalledWith(
        "/api/me",
        expect.objectContaining({
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "New Name",
            wardNo: 5,
            smsOptIn: false,
          }),
        }),
      );
    });
  });
});
