import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth/auth";
import { authorizeRoles, getRoles, getSession } from "@/lib/auth/session";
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

// ---- Mocks (paths must match the imports in admin.ts) ----------------------

vi.mock("@/lib/db", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    transaction: vi.fn(),
  },
}));

vi.mock("@/lib/auth/auth", () => ({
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

vi.mock("@/lib/auth/session", () => ({
  authorizeRoles: vi.fn(),
  getRoles: vi.fn(),
  getSession: vi.fn(),
  getYourRoles: vi.fn(),
}));

const mockDb = vi.mocked(db);
const mockAuthorizeRoles = vi.mocked(authorizeRoles);
const mockGetRoles = vi.mocked(getRoles);
const mockGetSession = vi.mocked(getSession);
const mockCreateUser = (auth.api as any).createUser;
const mockAdminApi = (auth.api as any).admin;

// ---- Helpers ---------------------------------------------------------------

/** chain(["from","where"], rows) => { from: () => ({ where: () => Promise<rows> }) } */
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

const asAdmin = () =>
  mockAuthorizeRoles.mockResolvedValue({
    authorized: true,
    user: { id: "admin-user-1" },
    roles: ["admin"],
  } as any);

const asNonAdmin = () =>
  mockAuthorizeRoles.mockResolvedValue({
    authorized: false,
    status: 403,
  } as any);

describe("Admin service", () => {
  const adminId = "admin-user-1";
  const targetUserId = "target-user-1";

  beforeEach(() => {
    // Clears implementations AND queued mockReturnValueOnce values.
    vi.resetAllMocks();
    asAdmin();
  });

  // ---------------------------------------------------------------------------
  describe("listStaff", () => {
    const asSession = (userId = adminId) =>
      mockGetSession.mockResolvedValue({ user: { id: userId } } as any);

    it("throws UNAUTHORIZED when there is no session", async () => {
      mockGetSession.mockResolvedValue(null as any);

      await expect(listStaff()).rejects.toThrow("UNAUTHORIZED");
      expect(mockDb.select).not.toHaveBeenCalled();
    });

    it("rejects farmers", async () => {
      asSession("farmer-1");
      mockGetRoles.mockResolvedValue(["farmer"]);

      await expect(listStaff()).rejects.toThrow("FORBIDDEN");
      expect(mockDb.select).not.toHaveBeenCalled();
    });

    it("rejects lab users (only admin, office and scientist may list)", async () => {
      asSession("lab-1");
      mockGetRoles.mockResolvedValue(["lab"]);

      await expect(listStaff()).rejects.toThrow("FORBIDDEN");
    });

    it("returns an empty paginated result when no users exist", async () => {
      asSession();
      mockGetRoles.mockResolvedValue(["admin"]);
      const list = staffListQuery([]);
      mockDb.select
        .mockReturnValueOnce(list.query as never)
        .mockReturnValueOnce(staffCountQuery(0));

      await expect(listStaff()).resolves.toEqual({
        data: [],
        page: 1,
        pageSize: 20,
        total: 0,
        totalPages: 0,
      });
    });

    it("returns users with their roles and staff profiles", async () => {
      asSession();
      mockGetRoles.mockResolvedValue(["admin"]);
      const rows = [
        {
          userId: targetUserId,
          name: "Test Staff",
          email: "staff@example.com",
          roles: ["office", "scientist"],
          officeId: 2,
          officeName: "District Agriculture Office",
          districtId: 5,
          districtNameEn: "Lalitpur",
        },
      ];
      mockDb.select
        .mockReturnValueOnce(staffListQuery(rows).query as never)
        .mockReturnValueOnce(staffCountQuery(1));

      const result = await listStaff();

      expect(result.data).toHaveLength(1);
      expect(result.data[0]).toMatchObject({
        userId: targetUserId,
        roles: ["office", "scientist"],
        officeId: 2,
        districtId: 5,
      });
      expect(result.total).toBe(1);
      expect(result.totalPages).toBe(1);
    });

    it("applies page and pageSize to limit, offset and totals", async () => {
      asSession();
      mockGetRoles.mockResolvedValue(["admin"]);
      const list = staffListQuery([]);
      mockDb.select
        .mockReturnValueOnce(list.query as never)
        .mockReturnValueOnce(staffCountQuery(25));

      const result = await listStaff({ page: 3, pageSize: 10 });

      expect(list.limit).toHaveBeenCalledWith(10);
      expect(list.offset).toHaveBeenCalledWith(20);
      expect(result).toMatchObject({ page: 3, pageSize: 10, total: 25, totalPages: 3 });
    });

    it("accepts all filters without error", async () => {
      asSession();
      mockGetRoles.mockResolvedValue(["admin"]);
      mockDb.select
        .mockReturnValueOnce(staffListQuery([]).query as never)
        .mockReturnValueOnce(staffCountQuery(0));

      await expect(
        listStaff({
          search: "ram",
          role: "lab",
          districtId: 5,
          officeId: 2,
          banned: true,
        }),
      ).resolves.toMatchObject({ total: 0 });
    });

    it("scopes office users to their office (looks up their staff profile first)", async () => {
      asSession("office-1");
      mockGetRoles.mockResolvedValue(["office"]);
      mockDb.select
        .mockReturnValueOnce(
          chain(["from", "where", "limit"], [{ officeId: 2, districtId: 5 }]),
        )
        .mockReturnValueOnce(staffListQuery([]).query as never)
        .mockReturnValueOnce(staffCountQuery(0));

      await expect(listStaff()).resolves.toMatchObject({ total: 0 });
      expect(mockDb.select).toHaveBeenCalledTimes(3);
    });

    it("rejects office users with no staff profile", async () => {
      asSession("office-1");
      mockGetRoles.mockResolvedValue(["office"]);
      mockDb.select.mockReturnValueOnce(chain(["from", "where", "limit"], []));

      await expect(listStaff()).rejects.toThrow("FORBIDDEN");
    });

    it("rejects office users whose profile has no office", async () => {
      asSession("office-1");
      mockGetRoles.mockResolvedValue(["office"]);
      mockDb.select.mockReturnValueOnce(
        chain(["from", "where", "limit"], [{ officeId: null, districtId: 5 }]),
      );

      await expect(listStaff()).rejects.toThrow("FORBIDDEN");
    });

    it("rejects scientists whose profile has no district", async () => {
      asSession("sci-1");
      mockGetRoles.mockResolvedValue(["scientist"]);
      mockDb.select.mockReturnValueOnce(
        chain(["from", "where", "limit"], [{ officeId: 2, districtId: null }]),
      );

      await expect(listStaff()).rejects.toThrow("FORBIDDEN");
    });
  });

  // ---------------------------------------------------------------------------
  describe("createStaff", () => {
    const staffData = {
      email: "Staff@Example.com",
      name: "Test Staff",
      password: "password123",
      role: "office" as const,
      districtId: 5,
      officeId: 2,
    };

    /** Mocks db.transaction; returns spies for the two inserts inside it. */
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
      return { profileValues, roleValues, roleOnConflict };
    }

    it("rejects non-admin users", async () => {
      asNonAdmin();

      await expect(createStaff(staffData)).rejects.toThrow("FORBIDDEN");
      expect(mockCreateUser).not.toHaveBeenCalled();
      expect(mockDb.transaction).not.toHaveBeenCalled();
    });

    it("rejects unauthenticated users", async () => {
      mockAuthorizeRoles.mockResolvedValue({ authorized: false, status: 401 } as any);

      await expect(createStaff(staffData)).rejects.toThrow("UNAUTHORIZED");
      expect(mockCreateUser).not.toHaveBeenCalled();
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
          role: "user",
          data: { mustChangePassword: true },
        },
      });
      expect(profileValues).toHaveBeenCalledWith({
        userId: "new-user-id",
        districtId: 5,
        officeId: 2,
      });
      expect(roleValues).toHaveBeenCalledWith({ userId: "new-user-id", roles: "office" });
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

  // ---------------------------------------------------------------------------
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
      asNonAdmin();

      await expect(
        updateStaff({ userId: targetUserId, role: "lab" }),
      ).rejects.toThrow("FORBIDDEN");

      expect(mockDb.delete).not.toHaveBeenCalled();
      expect(mockDb.insert).not.toHaveBeenCalled();
      expect(mockDb.update).not.toHaveBeenCalled();
    });

    it("updates the user's role and profile", async () => {
      await updateStaff({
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
      await updateStaff({ userId: targetUserId, role: "lab" });

      expect(mockDb.delete).toHaveBeenCalled();
      expect(mockDb.insert).toHaveBeenCalled();
      expect(mockDb.update).not.toHaveBeenCalled();
    });

    it("leaves roles alone when only profile fields are provided", async () => {
      await updateStaff({ userId: targetUserId, districtId: 3 });

      expect(mockDb.delete).not.toHaveBeenCalled();
      expect(mockDb.insert).not.toHaveBeenCalled();
      expect(mockDb.update).toHaveBeenCalledTimes(1);
    });

    it("allows clearing the district with null", async () => {
      await updateStaff({ userId: targetUserId, districtId: null });

      expect(mockDb.update).toHaveBeenCalledTimes(1);
    });
  });

  // ---------------------------------------------------------------------------
  describe("deactivateStaff", () => {
    it("rejects non-admin users", async () => {
      asNonAdmin();

      await expect(deactivateStaff(targetUserId)).rejects.toThrow("FORBIDDEN");
      expect(mockAdminApi.banUser).not.toHaveBeenCalled();
    });

    it("bans the target user for an admin", async () => {
      mockAdminApi.banUser.mockResolvedValue({});

      await deactivateStaff(targetUserId);

      expect(mockAdminApi.banUser).toHaveBeenCalledWith({
        body: { userId: targetUserId },
      });
    });
  });

  describe("reactivateStaff", () => {
    it("rejects non-admin users", async () => {
      asNonAdmin();

      await expect(reactivateStaff(targetUserId)).rejects.toThrow("FORBIDDEN");
      expect(mockAdminApi.unbanUser).not.toHaveBeenCalled();
    });

    it("unbans the target user for an admin", async () => {
      mockAdminApi.unbanUser.mockResolvedValue({});

      await reactivateStaff(targetUserId);

      expect(mockAdminApi.unbanUser).toHaveBeenCalledWith({
        body: { userId: targetUserId },
      });
    });
  });

  describe("resetStaffPassword", () => {
    it("rejects non-admin users", async () => {
      asNonAdmin();

      await expect(
        resetStaffPassword(targetUserId, "newPassword123"),
      ).rejects.toThrow("FORBIDDEN");
      expect(mockAdminApi.setUserPassword).not.toHaveBeenCalled();
    });

    it("resets the target user's password for an admin", async () => {
      mockAdminApi.setUserPassword.mockResolvedValue({});

      await resetStaffPassword(targetUserId, "newPassword123");

      expect(mockAdminApi.setUserPassword).toHaveBeenCalledWith({
        body: { userId: targetUserId, password: "newPassword123" },
      });
    });
  });

  // ---------------------------------------------------------------------------
  describe("Reference data creation", () => {
    const insertReturning = (row: Record<string, number>) =>
      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([row]),
        }),
      } as never);

    const cases: [string, () => Promise<unknown>, Record<string, number>][] = [
      [
        "createDistrict",
        () => createDistrict({ requesterId: adminId, nameEn: "Lalitpur", province: "Bagmati" }),
        { districtId: 1 },
      ],
      [
        "createMunicipality",
        () =>
          createMunicipality({
            requesterId: adminId,
            districtId: 1,
            nameEn: "Godawari",
            type: "municipality",
          }),
        { municipalityId: 2 },
      ],
      [
        "createCrop",
        () => createCrop({ requesterId: adminId, nameEn: "Tomato" }),
        { cropId: 3 },
      ],
      [
        "createDisease",
        () => createDisease({ requesterId: adminId, nameEn: "Late blight" }),
        { diseaseId: 4 },
      ],
      [
        "createOffice",
        () =>
          createOffice({
            requesterId: adminId,
            name: "District Office",
            level: "district",
            districtId: 1,
          }),
        { officeId: 5 },
      ],
    ];

    it.each(cases)("%s rejects non-admin users", async (_name, run, row) => {
      asNonAdmin();
      insertReturning(row);

      await expect(run()).rejects.toThrow("FORBIDDEN");
      expect(mockDb.insert).not.toHaveBeenCalled();
    });

    it.each(cases)("%s returns the new record's ID", async (_name, run, row) => {
      insertReturning(row);

      await expect(run()).resolves.toEqual(row);
      expect(mockDb.insert).toHaveBeenCalledTimes(1);
    });
  });
});
