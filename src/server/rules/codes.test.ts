import { describe, expect, it } from "vitest";
import {
  generateReportCode,
  generateSampleCode,
  parseReportCode,
  parseSampleCode,
} from "./codes";

describe("Code Generation", () => {
  const currentYear = new Date().getFullYear();

  describe("generateReportCode", () => {
    it("generates correct format for first identity", () => {
      expect(generateReportCode(1)).toBe(`RPT-${currentYear}-000001`);
    });

    it("generates correct format for larger identity", () => {
      expect(generateReportCode(123456)).toBe(`RPT-${currentYear}-123456`);
    });

    it("pads with leading zeros", () => {
      expect(generateReportCode(42)).toBe(`RPT-${currentYear}-000042`);
    });
  });

  describe("generateSampleCode", () => {
    it("generates correct format for first identity", () => {
      expect(generateSampleCode(1)).toBe(`SMP-${currentYear}-000001`);
    });

    it("generates correct format for larger identity", () => {
      expect(generateSampleCode(98765)).toBe(`SMP-${currentYear}-098765`);
    });
  });

  describe("parseReportCode", () => {
    it("parses valid report code", () => {
      const result = parseReportCode(`RPT-${currentYear}-000123`);
      expect(result).toEqual({ year: currentYear, sequence: 123 });
    });

    it("returns null for invalid format", () => {
      expect(parseReportCode("RPT-2026-123")).toBeNull();
      expect(parseReportCode("SMP-2026-000123")).toBeNull();
      expect(parseReportCode("invalid")).toBeNull();
    });
  });

  describe("parseSampleCode", () => {
    it("parses valid sample code", () => {
      const result = parseSampleCode(`SMP-${currentYear}-000456`);
      expect(result).toEqual({ year: currentYear, sequence: 456 });
    });

    it("returns null for invalid format", () => {
      expect(parseSampleCode("SMP-2026-456")).toBeNull();
      expect(parseSampleCode("RPT-2026-000456")).toBeNull();
      expect(parseSampleCode("invalid")).toBeNull();
    });
  });
});
