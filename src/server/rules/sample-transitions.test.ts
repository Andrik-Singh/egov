import { describe, expect, it } from "vitest";
import {
  getAllowedNextStatuses,
  isTerminalStatus,
  isValidTransition,
} from "./sample-transitions";

describe("Sample Status Transitions (SRS 5.1)", () => {
  it("allows registered -> in_transit", () => {
    expect(isValidTransition("registered", "in_transit")).toBe(true);
  });

  it("allows registered -> received", () => {
    expect(isValidTransition("registered", "received")).toBe(true);
  });

  it("allows registered -> rejected", () => {
    expect(isValidTransition("registered", "rejected")).toBe(true);
  });

  it("allows in_transit -> received", () => {
    expect(isValidTransition("in_transit", "received")).toBe(true);
  });

  it("allows in_transit -> rejected", () => {
    expect(isValidTransition("in_transit", "rejected")).toBe(true);
  });

  it("allows received -> testing", () => {
    expect(isValidTransition("received", "testing")).toBe(true);
  });

  it("allows received -> rejected", () => {
    expect(isValidTransition("received", "rejected")).toBe(true);
  });

  it("allows testing -> result_ready", () => {
    expect(isValidTransition("testing", "result_ready")).toBe(true);
  });

  it("allows testing -> rejected", () => {
    expect(isValidTransition("testing", "rejected")).toBe(true);
  });

  it("allows result_ready -> released", () => {
    expect(isValidTransition("result_ready", "released")).toBe(true);
  });

  it("allows result_ready -> testing (re-test)", () => {
    expect(isValidTransition("result_ready", "testing")).toBe(true);
  });

  it("blocks released -> any", () => {
    expect(isValidTransition("released", "testing")).toBe(false);
    expect(isValidTransition("released", "rejected")).toBe(false);
  });

  it("blocks rejected -> any", () => {
    expect(isValidTransition("rejected", "testing")).toBe(false);
    expect(isValidTransition("rejected", "released")).toBe(false);
  });

  it("blocks backward transitions", () => {
    expect(isValidTransition("received", "registered")).toBe(false);
    expect(isValidTransition("testing", "in_transit")).toBe(false);
    expect(isValidTransition("result_ready", "received")).toBe(false);
  });

  it("blocks skipping statuses", () => {
    expect(isValidTransition("registered", "testing")).toBe(false);
    expect(isValidTransition("registered", "result_ready")).toBe(false);
    expect(isValidTransition("registered", "released")).toBe(false);
    expect(isValidTransition("in_transit", "testing")).toBe(false);
    expect(isValidTransition("in_transit", "result_ready")).toBe(false);
    expect(isValidTransition("in_transit", "released")).toBe(false);
    expect(isValidTransition("received", "result_ready")).toBe(false);
    expect(isValidTransition("received", "released")).toBe(false);
  });

  it("returns correct allowed next statuses", () => {
    expect(getAllowedNextStatuses("registered")).toEqual([
      "in_transit",
      "received",
      "rejected",
    ]);
    expect(getAllowedNextStatuses("in_transit")).toEqual([
      "received",
      "rejected",
    ]);
    expect(getAllowedNextStatuses("received")).toEqual(["testing", "rejected"]);
    expect(getAllowedNextStatuses("testing")).toEqual([
      "result_ready",
      "rejected",
    ]);
    expect(getAllowedNextStatuses("result_ready")).toEqual([
      "released",
      "testing",
    ]);
    expect(getAllowedNextStatuses("released")).toEqual([]);
    expect(getAllowedNextStatuses("rejected")).toEqual([]);
  });

  it("identifies terminal statuses", () => {
    expect(isTerminalStatus("released")).toBe(true);
    expect(isTerminalStatus("rejected")).toBe(true);
    expect(isTerminalStatus("registered")).toBe(false);
    expect(isTerminalStatus("testing")).toBe(false);
    expect(isTerminalStatus("result_ready")).toBe(false);
  });
});
