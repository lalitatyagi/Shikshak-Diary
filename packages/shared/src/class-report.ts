import { z } from "zod";
import { studentSchema, type StudentDto } from "./classes.js";
import { DEFAULT_MIN_MISSES } from "./defaulters.js";
import type { StatusValue, TaskType } from "./enums.js";
import { percentOrNull } from "./home.js";

export const classReportStudentSchema = z.object({
  student: studentSchema,
  attendancePresent: z.number().int().nonnegative(),
  attendanceMarked: z.number().int().nonnegative(),
  attendancePct: z.number().int().min(0).max(100).nullable(),
  homeworkDone: z.number().int().nonnegative(),
  homeworkScored: z.number().int().nonnegative(),
  homeworkPending: z.number().int().nonnegative(),
  homeworkPct: z.number().int().min(0).max(100).nullable(),
  notebookChecked: z.number().int().nonnegative(),
  notebookScored: z.number().int().nonnegative(),
  notebookPending: z.number().int().nonnegative(),
  notebookPct: z.number().int().min(0).max(100).nullable(),
  weeklyTestCount: z.number().int().nonnegative(),
  weeklyTestAvgMarks: z.number().nullable(),
  pendingCount: z.number().int().nonnegative(),
  missCount: z.number().int().nonnegative(),
});

export const classReportSummarySchema = z.object({
  studentCount: z.number().int().nonnegative(),
  attendancePct: z.number().int().min(0).max(100).nullable(),
  homeworkPct: z.number().int().min(0).max(100).nullable(),
  notebookPct: z.number().int().min(0).max(100).nullable(),
  defaulterCount: z.number().int().nonnegative(),
});

export const classReportSchema = z.object({
  classId: z.string().min(1),
  className: z.string().min(1),
  academicYear: z.string().min(1),
  days: z.number().int().positive(),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  summary: classReportSummarySchema,
  students: z.array(classReportStudentSchema),
});

export type ClassReportStudent = z.infer<typeof classReportStudentSchema>;
export type ClassReportSummary = z.infer<typeof classReportSummarySchema>;
export type ClassReport = z.infer<typeof classReportSchema>;

export type ClassReportTaskInput = {
  type: TaskType;
  status: StatusValue;
  marks: number | null;
};

export type ClassReportStudentInput = {
  student: StudentDto;
  tasks: ClassReportTaskInput[];
};

function averagePct(values: Array<number | null>): number | null {
  const scored = values.filter((value): value is number => value != null);
  if (scored.length === 0) return null;
  return Math.round(scored.reduce((sum, value) => sum + value, 0) / scored.length);
}

/** One student's class-report row from task statuses already stored on the grid. */
export function summarizeClassStudent(
  input: ClassReportStudentInput,
): ClassReportStudent {
  let attendancePresent = 0;
  let attendanceMarked = 0;
  let homeworkDone = 0;
  let homeworkScored = 0;
  let homeworkPending = 0;
  let notebookChecked = 0;
  let notebookScored = 0;
  let notebookPending = 0;
  let weeklyTestCount = 0;
  let marksSum = 0;
  let marksCount = 0;
  let pendingCount = 0;
  let missCount = 0;

  for (const task of input.tasks) {
    if (task.status === "PENDING") pendingCount += 1;
    if (task.status === "NOT_DONE" || task.status === "NOT_CHECKED") {
      missCount += 1;
    }

    if (task.type === "ATTENDANCE") {
      if (task.status === "DONE") {
        attendancePresent += 1;
        attendanceMarked += 1;
      } else if (task.status === "ABSENT") {
        attendanceMarked += 1;
      }
    }

    if (task.type === "DAILY_HOMEWORK") {
      if (task.status === "DONE") {
        homeworkDone += 1;
        homeworkScored += 1;
      } else if (task.status === "NOT_DONE" || task.status === "INCOMPLETE") {
        homeworkScored += 1;
      } else if (task.status === "PENDING") {
        homeworkPending += 1;
      }
    }

    if (task.type === "NOTEBOOK_CHECK") {
      if (task.status === "CHECKED") {
        notebookChecked += 1;
        notebookScored += 1;
      } else if (task.status === "NOT_CHECKED" || task.status === "INCOMPLETE") {
        notebookScored += 1;
      } else if (task.status === "PENDING") {
        notebookPending += 1;
      }
    }

    if (task.type === "WEEKLY_TEST") {
      weeklyTestCount += 1;
      if (task.marks != null) {
        marksSum += task.marks;
        marksCount += 1;
      }
    }
  }

  return classReportStudentSchema.parse({
    student: input.student,
    attendancePresent,
    attendanceMarked,
    attendancePct: percentOrNull(attendancePresent, attendanceMarked),
    homeworkDone,
    homeworkScored,
    homeworkPending,
    homeworkPct: percentOrNull(homeworkDone, homeworkScored),
    notebookChecked,
    notebookScored,
    notebookPending,
    notebookPct: percentOrNull(notebookChecked, notebookScored),
    weeklyTestCount,
    weeklyTestAvgMarks:
      marksCount > 0 ? Math.round((marksSum / marksCount) * 10) / 10 : null,
    pendingCount,
    missCount,
  });
}

export function buildClassReport(input: {
  classId: string;
  className: string;
  academicYear: string;
  days: number;
  fromDate: string;
  toDate: string;
  students: ClassReportStudentInput[];
}): ClassReport {
  const students = input.students.map(summarizeClassStudent);
  return classReportSchema.parse({
    classId: input.classId,
    className: input.className,
    academicYear: input.academicYear,
    days: input.days,
    fromDate: input.fromDate,
    toDate: input.toDate,
    summary: {
      studentCount: students.length,
      attendancePct: averagePct(students.map((row) => row.attendancePct)),
      homeworkPct: averagePct(students.map((row) => row.homeworkPct)),
      notebookPct: averagePct(students.map((row) => row.notebookPct)),
      defaulterCount: students.filter(
        (row) => row.missCount >= DEFAULT_MIN_MISSES,
      ).length,
    },
    students,
  });
}
