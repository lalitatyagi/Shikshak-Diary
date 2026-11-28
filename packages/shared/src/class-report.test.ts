import { describe, expect, it } from "vitest";
import { buildClassReport } from "./class-report.js";
import type { StudentDto } from "./classes.js";

function student(rollNumber: number, name: string): StudentDto {
  return {
    id: `s${rollNumber}`,
    schoolId: "school",
    name,
    rollNumber,
    parentContact: null,
  };
}

describe("buildClassReport", () => {
  it("ignores unmarked attendance and pending homework in percentages", () => {
    const report = buildClassReport({
      classId: "c1",
      className: "8-B",
      academicYear: "2025-26",
      days: 30,
      fromDate: "2026-11-01",
      toDate: "2026-11-28",
      students: [
        {
          student: student(1, "Aarav"),
          tasks: [
            { type: "ATTENDANCE", status: "DONE", marks: null },
            { type: "ATTENDANCE", status: "ABSENT", marks: null },
            { type: "ATTENDANCE", status: "PENDING", marks: null },
            { type: "DAILY_HOMEWORK", status: "DONE", marks: null },
            { type: "DAILY_HOMEWORK", status: "NOT_DONE", marks: null },
            { type: "DAILY_HOMEWORK", status: "PENDING", marks: null },
            { type: "NOTEBOOK_CHECK", status: "CHECKED", marks: null },
            { type: "NOTEBOOK_CHECK", status: "NOT_CHECKED", marks: null },
            { type: "WEEKLY_TEST", status: "DONE", marks: 16 },
            { type: "WEEKLY_TEST", status: "DONE", marks: 18 },
          ],
        },
        {
          student: student(2, "Ananya"),
          tasks: [
            { type: "DAILY_HOMEWORK", status: "PENDING", marks: null },
            { type: "NOTEBOOK_CHECK", status: "PENDING", marks: null },
          ],
        },
      ],
    });

    const aarav = report.students[0]!;
    expect(aarav.attendancePct).toBe(50);
    expect(aarav.attendanceMarked).toBe(2);
    expect(aarav.homeworkPct).toBe(50);
    expect(aarav.homeworkPending).toBe(1);
    expect(aarav.notebookPct).toBe(50);
    expect(aarav.weeklyTestAvgMarks).toBe(17);
    expect(aarav.missCount).toBe(2);
    expect(aarav.pendingCount).toBe(2);

    const ananya = report.students[1]!;
    expect(ananya.attendancePct).toBeNull();
    expect(ananya.homeworkPct).toBeNull();
    expect(ananya.notebookPct).toBeNull();
    expect(ananya.weeklyTestAvgMarks).toBeNull();
    expect(ananya.pendingCount).toBe(2);

    expect(report.summary.studentCount).toBe(2);
    expect(report.summary.attendancePct).toBe(50);
    expect(report.summary.homeworkPct).toBe(50);
    expect(report.summary.notebookPct).toBe(50);
    expect(report.summary.defaulterCount).toBe(1);
  });
});
