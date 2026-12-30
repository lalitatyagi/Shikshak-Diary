import { describe, expect, it } from "vitest";
import { buildMonthCells, monthLabel, shiftMonth } from "./calendarMonth";

describe("calendarMonth", () => {
  it("builds a Monday-first December 2026 grid", () => {
    const cells = buildMonthCells(2026, 12);
    expect(cells).toHaveLength(35);
    expect(cells[0]).toEqual({
      date: "2026-11-30",
      dayOfMonth: 30,
      inMonth: false,
    });
    expect(cells[1]).toEqual({
      date: "2026-12-01",
      dayOfMonth: 1,
      inMonth: true,
    });
    expect(cells[26]).toEqual({
      date: "2026-12-26",
      dayOfMonth: 26,
      inMonth: true,
    });
    expect(cells.at(-1)?.inMonth).toBe(false);
  });

  it("shifts months across year boundaries", () => {
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(monthLabel(2026, 12)).toBe("December 2026");
  });
});
