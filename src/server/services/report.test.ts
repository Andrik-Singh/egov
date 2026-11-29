import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { getRoles, requireDistrictScope } from "@/lib/auth/session";
import * as reportService from "./report";


vi.mock("@/lib/db", () => ({
  db: {
    select: vi.fn(),
    transaction: vi.fn(),
  },
}));

vi.mock("@/lib/auth/session", () => ({
  getRoles: vi.fn(),
  getYourRoles: vi.fn(),
  getYourDistrict: vi.fn(),
  getDistrictScope: vi.fn(),
  getSession: vi.fn(),
  requireDistrictScope: vi.fn(),
}));

vi.mock("@/server/rules/codes", () => ({
  generateReportCode: vi.fn(
    (id: number) => `RPT-2026-${String(id).padStart(6, "0")}`,
  ),
}));

vi.mock("../validators/report-form-schema", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../validators/report-form-schema")>();
  return {
    ...actual,
    submitReportFormSchema: {
      parse: (d: any) => ({ photos: [], ...d }),
    },
  };
});

const selectLimit = (result: unknown[]) => ({
  from: vi.fn().mockReturnValue({
    where: vi.fn().mockReturnValue({
      limit: vi.fn().mockResolvedValue(result),
    }),
  }),
});

const mockReportId = 100;

/** Fake transaction client. */
const tx = {
  insert: vi.fn(),
  update: vi.fn(),
};

describe("Report Service - Business Rules", () => {
  const farmerUserId = "farmer-user-1";
  const officeUserId = "office-user-1";
  const districtId = 5;
  const cropId = 1;

  const validReportData = {
    cropId,
    symptomsText: "Yellow spots on leaves",
    severity: "unknown" as const,
    observedOn: new Date("2026-11-15"),
    districtId,
    photos: [],
  } as any;

  beforeEach(() => {
    vi.mocked(db.select).mockReset();
    vi.mocked(db.transaction).mockReset();
    vi.mocked(getRoles).mockReset();
    vi.mocked(requireDistrictScope).mockReset();
    tx.insert.mockReset();
    tx.update.mockReset();

    // db.transaction(cb) just runs cb with the fake tx
    vi.mocked(db.transaction).mockImplementation(async (cb: any) => cb(tx));

    // tx.insert(table).values(v) is awaitable AND has .returning()
    tx.insert.mockImplementation(() => ({
      values: vi.fn(() => {
        const p: any = Promise.resolve(undefined);
        p.returning = vi.fn().mockResolvedValue([{ reportId: mockReportId }]);
        return p;
      }),
    }));

    // tx.update(table).set(v).where(cond)
    tx.update.mockImplementation(() => ({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(undefined),
      }),
    }));
  });

  describe("Authorization - Role-based access", () => {
    it("allows farmer with a farmer profile to submit a report", async () => {
      vi.mocked(getRoles).mockResolvedValue(["farmer"]);
      vi.mocked(db.select)
        .mockReturnValueOnce(selectLimit([{ id: 10 }]) as any) // farmer lookup
        .mockReturnValueOnce(selectLimit([{ id: cropId }]) as any); // crop check

      const result = await reportService.submitReport(
        validReportData,
        farmerUserId,
        "web",
      );

      expect(result.reportId).toBe(mockReportId);
      expect(result.reportCode).toBe("RPT-2026-000100");
    });

    it("rejects a farmer user who has no farmer profile", async () => {
      vi.mocked(getRoles).mockResolvedValue(["farmer"]);
      vi.mocked(db.select).mockReturnValueOnce(selectLimit([]) as any);

      await expect(
        reportService.submitReport(validReportData, farmerUserId, "web"),
      ).rejects.toThrow("NO_FARMER_PROFILE");
      expect(db.transaction).not.toHaveBeenCalled();
    });

    it("rejects roles that cannot submit reports (scientist)", async () => {
      vi.mocked(getRoles).mockResolvedValue(["scientist"]);

      await expect(
        reportService.submitReport(validReportData, "sci-1", "web"),
      ).rejects.toThrow("FORBIDDEN");
      expect(db.select).not.toHaveBeenCalled();
    });

    it("allows office user to submit a report in their district", async () => {
      vi.mocked(getRoles).mockResolvedValue(["office"]);
      vi.mocked(requireDistrictScope).mockResolvedValue(undefined);
      vi.mocked(db.select).mockReturnValueOnce(
        selectLimit([{ id: cropId }]) as any,
      );

      const result = await reportService.submitReport(
        validReportData,
        officeUserId,
        "office_assisted",
      );

      expect(requireDistrictScope).toHaveBeenCalledWith(
        officeUserId,
        districtId,
      );
      expect(result.reportId).toBe(mockReportId);
    });

    it("rejects office user submitting for a different district", async () => {
      vi.mocked(getRoles).mockResolvedValue(["office"]);
      vi.mocked(requireDistrictScope).mockRejectedValue(
        new Error("FORBIDDEN_DISTRICT"),
      );

      await expect(
        reportService.submitReport(
          { ...validReportData, districtId: 99 },
          officeUserId,
          "web",
        ),
      ).rejects.toThrow("FORBIDDEN_DISTRICT");
      expect(db.transaction).not.toHaveBeenCalled();
    });

    it("lets admin skip the farmer-profile and district checks", async () => {
      vi.mocked(getRoles).mockResolvedValue(["admin"]);
      vi.mocked(db.select).mockReturnValueOnce(
        selectLimit([{ id: cropId }]) as any,
      );

      const result = await reportService.submitReport(
        validReportData,
        "admin-1",
        "web",
      );

      expect(requireDistrictScope).not.toHaveBeenCalled();
      expect(result.reportId).toBe(mockReportId);
    });
  });

  describe("Validation and persistence", () => {
    it("rejects an unknown crop", async () => {
      vi.mocked(getRoles).mockResolvedValue(["office"]);
      vi.mocked(requireDistrictScope).mockResolvedValue(undefined);
      vi.mocked(db.select).mockReturnValueOnce(selectLimit([]) as any);

      await expect(
        reportService.submitReport(validReportData, officeUserId, "web"),
      ).rejects.toThrow("CROP_NOT_FOUND");
      expect(db.transaction).not.toHaveBeenCalled();
    });

    it("inserts the report as 'submitted' with the channel and creator", async () => {
      vi.mocked(getRoles).mockResolvedValue(["office"]);
      vi.mocked(requireDistrictScope).mockResolvedValue(undefined);
      vi.mocked(db.select).mockReturnValueOnce(
        selectLimit([{ id: cropId }]) as any,
      );

      let inserted: any;
      tx.insert.mockImplementationOnce(() => ({
        values: vi.fn((v: any) => {
          inserted = v;
          return { returning: vi.fn().mockResolvedValue([{ reportId: 7 }]) };
        }),
      }));

      const result = await reportService.submitReport(
        validReportData,
        officeUserId,
        "office_assisted",
      );

      expect(inserted).toMatchObject({
        cropId,
        districtId,
        channel: "office_assisted",
        status: "submitted",
        createdBy: officeUserId,
      });
      expect(result).toEqual({ reportId: 7, reportCode: "RPT-2026-000007" });
      expect(tx.update).toHaveBeenCalledTimes(1);
    });

    it("inserts one row per attached photo", async () => {
      vi.mocked(getRoles).mockResolvedValue(["office"]);
      vi.mocked(requireDistrictScope).mockResolvedValue(undefined);
      vi.mocked(db.select).mockReturnValueOnce(
        selectLimit([{ id: cropId }]) as any,
      );

      // record every payload passed to .values()
      const valuesCalls: any[] = [];
      tx.insert.mockImplementation(() => ({
        values: vi.fn((v: any) => {
          valuesCalls.push(v);
          const p: any = Promise.resolve(undefined);
          p.returning = vi.fn().mockResolvedValue([{ reportId: mockReportId }]);
          return p;
        }),
      }));

      await reportService.submitReport(
        {
          ...validReportData,
          photos: [
            { fileId: "f1", url: "http://x/1.jpg", caption: "leaf" },
            { fileId: "f2", url: "http://x/2.jpg", caption: "stem" },
          ],
        },
        officeUserId,
        "web",
      );
      const photoRows = valuesCalls.slice(1).flat();
      expect(photoRows).toHaveLength(2);
      expect(photoRows).toEqual([
        expect.objectContaining({ reportId: mockReportId, url: "http://x/1.jpg" }),
        expect.objectContaining({ reportId: mockReportId, url: "http://x/2.jpg" }),
      ]);
    });
  });
});
