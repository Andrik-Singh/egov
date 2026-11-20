import { describe, expect, it } from "vitest";
import {
  type Capability,
  can,
  canAny,
  rolesWithCapability,
} from "./permissions";

describe("Permission Matrix (PROJECTSTRUCTURE.md §6)", () => {
  const _capabilities: Capability[] = [
    "report:submit",
    "report:view",
    "report:update-status",
    "farmer:register",
    "sample:register",
    "sample:transition",
    "result:enter",
    "result:verify-release",
    "result:view-released",
    "query:open",
    "query:reply",
    "notice:publish",
    "alert:publish",
    "event:manage",
    "admin:users",
    "admin:reference",
    "admin:audit",
    "admin:settings",
  ];

  describe("Farmer role", () => {
    it("can submit own report", () => {
      expect(can("farmer", "report:submit", "own")).toBe("own");
    });

    it("can view own reports", () => {
      expect(can("farmer", "report:view", "own")).toBe("own");
    });

    it("can view released results for own reports", () => {
      expect(can("farmer", "result:view-released", "own")).toBe("own");
    });

    it("can open queries", () => {
      expect(can("farmer", "query:open", "own")).toBe("own");
    });

    it("cannot register farmers", () => {
      expect(can("farmer", "farmer:register")).toBe(false);
    });

    it("cannot manage samples", () => {
      expect(can("farmer", "sample:register")).toBe(false);
      expect(can("farmer", "sample:transition")).toBe(false);
    });
  });

  describe("Office role", () => {
    it("can submit reports for farmers in district", () => {
      expect(can("office", "report:submit", "district")).toBe("district");
    });

    it("can view reports in district", () => {
      expect(can("office", "report:view", "district")).toBe("district");
    });

    it("can register farmers in district", () => {
      expect(can("office", "farmer:register", "district")).toBe("district");
    });

    it("can view released results in district", () => {
      expect(can("office", "result:view-released", "district")).toBe(
        "district",
      );
    });

    it("can open queries", () => {
      expect(can("office", "query:open")).toBe("allow");
    });

    it("cannot update report status", () => {
      expect(can("office", "report:update-status")).toBe(false);
    });

    it("cannot manage samples or results", () => {
      expect(can("office", "sample:register")).toBe(false);
      expect(can("office", "result:verify-release")).toBe(false);
    });
  });

  describe("Lab role", () => {
    it("can view all reports", () => {
      expect(can("lab", "report:view")).toBe("allow");
    });

    it("can register samples", () => {
      expect(can("lab", "sample:register")).toBe("allow");
    });

    it("can transition sample status", () => {
      expect(can("lab", "sample:transition")).toBe("allow");
    });

    it("can enter results", () => {
      expect(can("lab", "result:enter")).toBe("allow");
    });

    it("can view released results", () => {
      expect(can("lab", "result:view-released")).toBe("allow");
    });

    it("cannot verify/release results", () => {
      expect(can("lab", "result:verify-release")).toBe(false);
    });
  });

  describe("Scientist role", () => {
    it("can view all reports", () => {
      expect(can("scientist", "report:view")).toBe("allow");
    });

    it("can update report status", () => {
      expect(can("scientist", "report:update-status")).toBe("allow");
    });

    it("can register samples", () => {
      expect(can("scientist", "sample:register")).toBe("allow");
    });

    it("can transition sample status", () => {
      expect(can("scientist", "sample:transition")).toBe("allow");
    });

    it("can enter results", () => {
      expect(can("scientist", "result:enter")).toBe("allow");
    });

    it("can verify and release results", () => {
      expect(can("scientist", "result:verify-release")).toBe("allow");
    });

    it("can view released results", () => {
      expect(can("scientist", "result:view-released")).toBe("allow");
    });

    it("can reply to queries", () => {
      expect(can("scientist", "query:reply")).toBe("allow");
    });

    it("can publish notices and advisories", () => {
      expect(can("scientist", "notice:publish")).toBe("allow");
    });

    it("can publish early-warning alerts (BR-05)", () => {
      expect(can("scientist", "alert:publish")).toBe("allow");
    });

    it("can manage events", () => {
      expect(can("scientist", "event:manage")).toBe("allow");
    });
  });

  describe("Info role", () => {
    it("can publish notices and advisories", () => {
      expect(can("info", "notice:publish")).toBe("allow");
    });

    it("cannot publish early-warning alerts", () => {
      expect(can("info", "alert:publish")).toBe(false);
    });

    it("can manage events", () => {
      expect(can("info", "event:manage")).toBe("allow");
    });
  });

  describe("Admin role", () => {
    it("can view all reports", () => {
      expect(can("admin", "report:view")).toBe("allow");
    });

    it("can view released results", () => {
      expect(can("admin", "result:view-released")).toBe("allow");
    });

    it("can manage users", () => {
      expect(can("admin", "admin:users")).toBe("allow");
    });

    it("can manage reference data", () => {
      expect(can("admin", "admin:reference")).toBe("allow");
    });

    it("can view audit log", () => {
      expect(can("admin", "admin:audit")).toBe("allow");
    });

    it("can manage settings", () => {
      expect(can("admin", "admin:settings")).toBe("allow");
    });
  });

  describe("canAny helper", () => {
    it("returns true if any role has capability", () => {
      expect(canAny(["farmer", "office"], "report:view", "own")).toBe("own");
      expect(canAny(["farmer", "office"], "report:view", "district")).toBe(
        "district",
      );
    });

    it("returns false if no role has capability", () => {
      expect(canAny(["farmer"], "sample:register")).toBe(false);
    });

    it("prefers 'allow' over scoped access", () => {
      expect(canAny(["lab", "office"], "report:view", "district")).toBe(
        "allow",
      );
    });
  });

  describe("rolesWithCapability", () => {
    it("returns correct roles for report:submit", () => {
      expect(rolesWithCapability("report:submit")).toEqual([
        "farmer",
        "office",
      ]);
    });

    it("returns correct roles for result:verify-release (BR-03)", () => {
      expect(rolesWithCapability("result:verify-release")).toEqual([
        "scientist",
      ]);
    });

    it("returns correct roles for alert:publish (BR-05)", () => {
      expect(rolesWithCapability("alert:publish")).toEqual(["scientist"]);
    });

    it("returns correct roles for admin:users", () => {
      expect(rolesWithCapability("admin:users")).toEqual(["admin"]);
    });
  });
});
