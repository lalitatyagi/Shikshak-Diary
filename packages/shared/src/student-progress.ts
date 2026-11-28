import { summarizeClassStudent } from "./class-report.js";
import type { StudentDto } from "./classes.js";
import type { StudentReportTask } from "./report.js";

const STUB_STUDENT: StudentDto = {
  id: "student",
  schoolId: "school",
  name: "Student",
  rollNumber: 1,
  parentContact: null,
};

export type StudentProgress = {
  attendancePresent: number;
  attendanceAbsent: number;
  attendanceMarked: number;
  attendancePct: number | null;
  homeworkAssigned: number;
  homeworkDone: number;
  homeworkNotDone: number;
  homeworkIncomplete: number;
  homeworkPending: number;
  homeworkPct: number | null;
  notebookChecked: number;
  notebookNotChecked: number;
  notebookIncomplete: number;
  notebookPending: number;
  notebookPct: number | null;
  /** Latest notebook row marked checked, or null when none are checked. */
  lastNotebookCheckOn: string | null;
  weeklyTestCount: number;
  weeklyTestAvgMarks: number | null;
  attendance: StudentReportTask[];
  homework: StudentReportTask[];
  notebook: StudentReportTask[];
  tests: StudentReportTask[];
  holiday: StudentReportTask[];
};

function countStatus(
  tasks: StudentReportTask[],
  status: StudentReportTask["status"],
): number {
  return tasks.filter((task) => task.status === status).length;
}

/**
 * Split one student's tasks into the same percentages the class table uses.
 */
export function describeStudentProgress(
  tasks: StudentReportTask[],
): StudentProgress {
  const counts = summarizeClassStudent({
    student: STUB_STUDENT,
    tasks: tasks.map((task) => ({
      type: task.type,
      status: task.status,
      marks: task.marks,
    })),
  });

  const attendance = tasks.filter((task) => task.type === "ATTENDANCE");
  const homework = tasks.filter((task) => task.type === "DAILY_HOMEWORK");
  const notebook = tasks.filter((task) => task.type === "NOTEBOOK_CHECK");
  const checkedOn = notebook
    .filter((task) => task.status === "CHECKED")
    .map((task) => task.assignedOn)
    .sort();

  return {
    attendancePresent: counts.attendancePresent,
    attendanceAbsent: counts.attendanceMarked - counts.attendancePresent,
    attendanceMarked: counts.attendanceMarked,
    attendancePct: counts.attendancePct,
    homeworkAssigned: homework.length,
    homeworkDone: counts.homeworkDone,
    homeworkNotDone: countStatus(homework, "NOT_DONE"),
    homeworkIncomplete: countStatus(homework, "INCOMPLETE"),
    homeworkPending: counts.homeworkPending,
    homeworkPct: counts.homeworkPct,
    notebookChecked: counts.notebookChecked,
    notebookNotChecked: countStatus(notebook, "NOT_CHECKED"),
    notebookIncomplete: countStatus(notebook, "INCOMPLETE"),
    notebookPending: counts.notebookPending,
    notebookPct: counts.notebookPct,
    lastNotebookCheckOn: checkedOn.at(-1) ?? null,
    weeklyTestCount: counts.weeklyTestCount,
    weeklyTestAvgMarks: counts.weeklyTestAvgMarks,
    attendance,
    homework,
    notebook,
    tests: tasks.filter((task) => task.type === "WEEKLY_TEST"),
    holiday: tasks.filter((task) => task.type === "HOLIDAY_HOMEWORK"),
  };
}
