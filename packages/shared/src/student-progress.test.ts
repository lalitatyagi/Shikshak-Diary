import { describe, expect, it } from "vitest";
import type { StudentReportTask } from "./report.js";
import { describeStudentProgress } from "./student-progress.js";

function task(
  partial: Pick<StudentReportTask, "taskId" | "type" | "status"> &
    Partial<StudentReportTask>,
): StudentReportTask {
  return {
    title: partial.taskId,
    assignedOn: "2026-11-01",
    dueOn: "2026-11-01",
    maxMarks: null,
    totalParts: null,
    marks: null,
    partsDone: null,
    remark: null,
    ...partial,
  };
}

describe("describeStudentProgress", () => {
  it("uses the class-table percentages and ignores unmarked rows", () => {
    const progress = describeStudentProgress([
      task({ taskId: "a1", type: "ATTENDANCE", status: "DONE", assignedOn: "2026-11-02" }),
      task({ taskId: "a2", type: "ATTENDANCE", status: "ABSENT", assignedOn: "2026-11-03" }),
      task({ taskId: "a3", type: "ATTENDANCE", status: "PENDING", assignedOn: "2026-11-04" }),
      task({ taskId: "h1", type: "DAILY_HOMEWORK", status: "DONE" }),
      task({ taskId: "h2", type: "DAILY_HOMEWORK", status: "NOT_DONE", remark: "Left at home" }),
      task({ taskId: "h3", type: "DAILY_HOMEWORK", status: "PENDING" }),
      task({ taskId: "n1", type: "NOTEBOOK_CHECK", status: "CHECKED", assignedOn: "2026-11-10" }),
      task({ taskId: "n2", type: "NOTEBOOK_CHECK", status: "NOT_CHECKED", assignedOn: "2026-11-20" }),
      task({ taskId: "n3", type: "NOTEBOOK_CHECK", status: "CHECKED", assignedOn: "2026-11-05" }),
      task({
        taskId: "t1",
        type: "WEEKLY_TEST",
        status: "DONE",
        marks: 16,
        maxMarks: 20,
      }),
      task({
        taskId: "p1",
        type: "HOLIDAY_HOMEWORK",
        status: "INCOMPLETE",
        partsDone: 2,
        totalParts: 5,
      }),
    ]);

    expect(progress.attendancePct).toBe(50);
    expect(progress.attendancePresent).toBe(1);
    expect(progress.attendanceAbsent).toBe(1);
    expect(progress.attendanceMarked).toBe(2);
    expect(progress.homeworkPct).toBe(50);
    expect(progress.homeworkAssigned).toBe(3);
    expect(progress.homeworkPending).toBe(1);
    expect(progress.homeworkNotDone).toBe(1);
    expect(progress.notebookPct).toBe(67);
    expect(progress.lastNotebookCheckOn).toBe("2026-11-10");
    expect(progress.weeklyTestAvgMarks).toBe(16);
    expect(progress.holiday).toHaveLength(1);
    expect(progress.homework[1]?.remark).toBe("Left at home");
  });

  it("leaves percentages empty when nothing is scored", () => {
    const progress = describeStudentProgress([
      task({ taskId: "h1", type: "DAILY_HOMEWORK", status: "PENDING" }),
    ]);
    expect(progress.attendancePct).toBeNull();
    expect(progress.homeworkPct).toBeNull();
    expect(progress.notebookPct).toBeNull();
    expect(progress.weeklyTestAvgMarks).toBeNull();
    expect(progress.lastNotebookCheckOn).toBeNull();
  });
});