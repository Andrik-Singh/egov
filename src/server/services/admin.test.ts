import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth/auth";
import { requireAdmin } from "@/lib/auth/session";
import {
  listStaff,
  createStaff,
  updateStaff,
  deactivateStaff,
  reactivateStaff,
  resetStaffPassword,
  createDistrict,
} from "./admin";

vi.mock("@/lib/db", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    transaction: vi.fn(),
  },
}));

vi.mock("@/lib/session", () => ({
  requireAdmin: vi.fn(),
  requireAuthAndRoles: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      createUser: vi.fn(),
      admin: {
        banUser: vi.fn(),
        unbanUser: vi.fn(),
        setUserPassword: vi.fn(),
      },
    },
  },
}));

const mockDb = vi.mocked(db);
const mockRequireAdmin = vi.mocked(requireAdmin);
const mockCreateUser = (auth.api as any).createUser;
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

/**
 * listStaff data query:
 * select().from().leftJoin().leftJoin().leftJoin().where().orderBy().limit().offset()
 * Returns the query plus spies for limit and offset.
 */
function staffListQuery(rows: unknown[]) {
  const offset = vi.fn().mockResolvedValue(rows);
  const limit = vi.fn().mockReturnValue({ offset });
  const orderBy = vi.fn().mockReturnValue({ limit });
  const where = vi.fn().mockReturnValue({ orderBy });
  const join3 = { where };
  const join2 = { leftJoin: vi.fn().mockReturnValue(join3) };
  const join1 = { leftJoin: vi.fn().mockReturnValue(join2) };
  const from = { leftJoin: vi.fn().mockReturnValue(join1) };
  return { query: { from: vi.fn().mockReturnValue(from) }, limit, offset };
}

const staffCountQuery = (total: number) =>
  chain(["from", "leftJoin", "where"], [{ total }]);

describe("Admin service", () => {
  const adminId = "admin-user-1";
  const targetUserId = "target-user-1";

  beforeEach(() => {
    // Reset also clears unused mockReturnValueOnce / mockRejectedValueOnce
    // queues so one test cannot leak into the next.
    vi.resetAllMocks();
    mockRequireAdmin.mockResolvedValue(undefined);
  });

  describe("listStaff", () => {
    it("rejects users without the admin role", async () => {
      mockRequireAdmin.mockRejectedValueOnce(new Error("FORBIDDEN"));

      await expect(listStaff(adminId)).rejects.toThrow("FORBIDDEN");

      expect(mockRequireAdmin).toHaveBeenCalled();
      expect(mockDb.select).not.toHaveBeenCalled();
    });

    it("returns an empty paginated result when no users exist", async () => {
      const list = staffListQuery([]);
      mockDb.select
        .mockReturnValueOnce(list.query as never)
        .mockReturnValueOnce(staffCountQuery(0));

      const result = await listStaff(adminId);

      expect(result).toEqual({
        data: [],
        page: 1,
        pageSize: 20,
        total: 0,
        totalPages: 0,
      });
      expect(mockRequireAdmin).toHaveBeenCalled();
    });

    it("returns users with their roles and staff profiles", async () => {
      const rows = [
        {
          userId: targetUserId,
          name: "Test Staff",
          email: "staff@example.com",
          image: null,
          phoneNumber: "9812345678",
          phoneNumberVerified: true,
          createdAt: new Date("2026-01-01"),
          roles: ["office", "scientist"],
          officeId: 2,
          officeName: "District Agriculture Office",
          districtId: 5,
          districtNameEn: "Lalitpur",
          districtNameNe: "ललितपुर",
        },
      ];
      const list = staffListQuery(rows);
      mockDb.select
        .mockReturnValueOnce(list.query as never)
        .mockReturnValueOnce(staffCountQuery(1));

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

    it("applies page and pageSize to limit, offset and totals", async () => {
      const list = staffListQuery([]);
      mockDb.select
        .mockReturnValueOnce(list.query as never)
        .mockReturnValueOnce(staffCountQuery(25));

      const result = await listStaff(adminId, { page: 3, pageSize: 10 });

      expect(list.limit).toHaveBeenCalledWith(10);
      expect(list.offset).toHaveBeenCalledWith(20);
      expect(result).toMatchObject({
        page: 3,
        pageSize: 10,
        total: 25,
        totalPages: 3,
      });
    });

    it("accepts all filters without error", async () => {
      const list = staffListQuery([]);
      mockDb.select
        .mockReturnValueOnce(list.query as never)
        .mockReturnValueOnce(staffCountQuery(0));

      await expect(
        listStaff(adminId, {
          search: "ram",
          role: "lab",
          districtId: 5,
          officeId: 2,
          banned: true,
        }),
      ).resolves.toMatchObject({ total: 0 });
    });
  });

  describe("createStaff", () => {
    const staffData = {
      email: "Staff@Example.com",
      name: "Test Staff",
      password: "password123",
      role: "office" as const,
      districtId: 5,
      officeId: 2,
    };

    /** Mocks db.transaction and returns spies for the two inserts inside it. */
    function mockTransaction() {
      const profileValues = vi.fn().mockResolvedValue(undefined);
      const roleOnConflict = vi.fn().mockResolvedValue(undefined);
      const roleValues = vi
        .fn()
        .mockReturnValue({ onConflictDoNothing: roleOnConflict });
      const tx = {
        insert: vi
          .fn()
          .mockReturnValueOnce({ values: profileValues })
          .mockReturnValueOnce({ values: roleValues }),
      };
      (mockDb.transaction as any).mockImplementation(async (cb: any) => cb(tx));
      return { profileValues, roleValues, roleOnConflict, tx };
    }

    it("rejects non-admin users", async () => {
      mockRequireAdmin.mockRejectedValueOnce(new Error("FORBIDDEN"));

      await expect(createStaff(staffData)).rejects.toThrow("FORBIDDEN");

      expect(mockCreateUser).not.toHaveBeenCalled();
      expect(mockDb.transaction).not.toHaveBeenCalled();
    });

    it("creates a Better Auth user, staff profile and role", async () => {
      mockCreateUser.mockResolvedValue({ user: { id: "new-user-id" } });
      const { profileValues, roleValues, roleOnConflict } = mockTransaction();

      const result = await createStaff(staffData);

      expect(result).toEqual({ userId: "new-user-id" });
      expect(mockCreateUser).toHaveBeenCalledWith({
        body: {
          email: "staff@example.com", // lower-cased
          password: staffData.password,
          name: staffData.name,
          role: "user", // non-admin staff are plain Better Auth users
          data: { mustChangePassword: true },
        },
      });
      expect(profileValues).toHaveBeenCalledWith({
        userId: "new-user-id",
        districtId: 5,
        officeId: 2,
      });
      expect(roleValues).toHaveBeenCalledWith({
        userId: "new-user-id",
        roles: "office",
      });
      expect(roleOnConflict).toHaveBeenCalled();
    });

    it("gives admins the admin role in Better Auth", async () => {
      mockCreateUser.mockResolvedValue({ user: { id: "new-admin-id" } });
      mockTransaction();

      await createStaff({ ...staffData, role: "admin" });

      expect(mockCreateUser).toHaveBeenCalledWith({
        body: expect.objectContaining({ role: "admin" }),
      });
    });

    it("stores null district and office when they are omitted", async () => {
      mockCreateUser.mockResolvedValue({ user: { id: "new-user-id" } });
      const { profileValues } = mockTransaction();

      await createStaff({
        email: "lab@example.com",
        name: "Lab Tech",
        password: "password123",
        role: "lab",
      });

      expect(profileValues).toHaveBeenCalledWith({
        userId: "new-user-id",
        districtId: null,
        officeId: null,
      });
    });

    it("deletes the auth user and rethrows when saving the profile fails", async () => {
      mockCreateUser.mockResolvedValue({ user: { id: "new-user-id" } });
      (mockDb.transaction as any).mockRejectedValue(new Error("db down"));
      mockDb.delete.mockReturnValue(chain(["where"], undefined));

      await expect(createStaff(staffData)).rejects.toThrow("db down");

      expect(mockDb.delete).toHaveBeenCalledTimes(1);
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
      mockRequireAdmin.mockRejectedValueOnce(new Error("FORBIDDEN"));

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

    it("leaves roles alone when only profile fields are provided", async () => {
      await updateStaff({
        requesterId: adminId,
        userId: targetUserId,
        districtId: 3,
      });

      expect(mockDb.delete).not.toHaveBeenCalled();
      expect(mockDb.insert).not.toHaveBeenCalled();
      expect(mockDb.update).toHaveBeenCalledTimes(1);
    });

    it("allows clearing the district with null", async () => {
      await updateStaff({
        requesterId: adminId,
        userId: targetUserId,
        districtId: null,
      });

      expect(mockDb.update).toHaveBeenCalledTimes(1);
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
    beforeEach(() => {
      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([{ districtId: 1 }]),
        }),
      } as never);
    });

    const addDistrict = () =>
      createDistrict({
        requesterId: adminId,
        nameEn: "Lalitpur",
        province: "Bagmati",
      });

    it("createDistrict rejects non-admin users", async () => {
      mockRequireAdmin.mockRejectedValueOnce(new Error("FORBIDDEN"));

      await expect(addDistrict()).rejects.toThrow("FORBIDDEN");
      expect(mockDb.insert).not.toHaveBeenCalled();
    });

    it("createDistrict returns the new record's ID", async () => {
      await expect(addDistrict()).resolves.toEqual({ districtId: 1 });

      expect(mockRequireAdmin).toHaveBeenCalled();
      expect(mockDb.insert).toHaveBeenCalledTimes(1);
    });
  });
});
