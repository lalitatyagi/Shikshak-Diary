import { describe, expect, it } from "vitest";
import {
  allowedStatusesForType,
  completeStatusForType,
  isStatusAllowedForType,
  longPressStatuses,
  nextStatus,
  primaryTapStatus,
} from "./status-cycle.js";

describe("primaryTapStatus", () => {
  it("toggles DONE ↔ NOT_DONE for homework", () => {
    expect(primaryTapStatus("DAILY_HOMEWORK", "PENDING")).toBe("DONE");
    expect(primaryTapStatus("DAILY_HOMEWORK", "DONE")).toBe("NOT_DONE");
    expect(primaryTapStatus("DAILY_HOMEWORK", "NOT_DONE")).toBe("DONE");
  });

  it("toggles CHECKED ↔ NOT_CHECKED for notebook checks", () => {
    expect(primaryTapStatus("NOTEBOOK_CHECK", "PENDING")).toBe("CHECKED");
    expect(primaryTapStatus("NOTEBOOK_CHECK", "CHECKED")).toBe("NOT_CHECKED");
    expect(primaryTapStatus("NOTEBOOK_CHECK", "NOT_CHECKED")).toBe("CHECKED");
  });

  it("toggles Present (DONE) ↔ Absent for attendance", () => {
    expect(primaryTapStatus("ATTENDANCE", "PENDING")).toBe("DONE");
    expect(primaryTapStatus("ATTENDANCE", "DONE")).toBe("ABSENT");
    expect(primaryTapStatus("ATTENDANCE", "ABSENT")).toBe("DONE");
  });

  it("does not allow CHECKED on homework", () => {
    expect(isStatusAllowedForType("DAILY_HOMEWORK", "CHECKED")).toBe(false);
    expect(isStatusAllowedForType("NOTEBOOK_CHECK", "DONE")).toBe(false);
    expect(isStatusAllowedForType("ATTENDANCE", "NOT_DONE")).toBe(false);
  });
});

describe("longPressStatuses", () => {
  it("offers no extra statuses for an exercise", () => {
    expect(longPressStatuses("DAILY_HOMEWORK")).toEqual([]);
  });

  it("offers incomplete, absent, and pending for notebook checks", () => {
    expect(longPressStatuses("NOTEBOOK_CHECK")).toEqual([
      "INCOMPLETE",
      "ABSENT",
      "PENDING",
    ]);
  });

  it("offers late and pending for attendance", () => {
    expect(longPressStatuses("ATTENDANCE")).toEqual(["INCOMPLETE", "PENDING"]);
  });
});

describe("completeStatusForType", () => {
  it("maps bulk complete to DONE or CHECKED by type", () => {
    expect(completeStatusForType("DAILY_HOMEWORK")).toBe("DONE");
    expect(completeStatusForType("NOTEBOOK_CHECK")).toBe("CHECKED");
    expect(completeStatusForType("ATTENDANCE")).toBe("DONE");
  });
});

describe("allowedStatusesForType / nextStatus", () => {
  it("lists the statuses a teacher can set for each type", () => {
    expect(allowedStatusesForType("DAILY_HOMEWORK")).toEqual([
      "PENDING",
      "DONE",
      "NOT_DONE",
    ]);
    expect(isStatusAllowedForType("DAILY_HOMEWORK", "INCOMPLETE")).toBe(false);
    expect(isStatusAllowedForType("DAILY_HOMEWORK", "ABSENT")).toBe(false);
    expect(allowedStatusesForType("NOTEBOOK_CHECK")).toEqual([
      "PENDING",
      "CHECKED",
      "NOT_CHECKED",
      "INCOMPLETE",
      "ABSENT",
    ]);
    expect(allowedStatusesForType("ATTENDANCE")).toEqual([
      "PENDING",
      "DONE",
      "ABSENT",
      "INCOMPLETE",
    ]);
  });

  it("keeps nextStatus as an alias of primaryTapStatus", () => {
    expect(nextStatus("WEEKLY_TEST", "INCOMPLETE")).toBe("DONE");
  });
});
