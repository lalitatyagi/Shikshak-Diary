import type { ReactNode } from "react";
import {
  describeKolkataDay,
  describeStudentProgress,
  friendlyStatus,
  toWhatsAppDigits,
  type StudentReport,
  type StudentReportTask,
} from "@classroom-tracker/shared";

function pct(value: number | null): string {
  return value == null ? "—" : `${value}%`;
}

function phoneLabel(contact: string | null): string {
  if (!contact) return "No parent phone";
  const digits = toWhatsAppDigits(contact);
  if (!digits) return contact;
  return `+${digits.slice(0, 2)} ${digits.slice(2)}`;
}

function resultLabel(task: StudentReportTask): string {
  if (task.type === "ATTENDANCE" && task.status === "DONE") return "Present";
  if (task.type === "WEEKLY_TEST" && task.marks != null) {
    return task.maxMarks != null
      ? `${task.marks} / ${task.maxMarks}`
      : String(task.marks);
  }
  if (task.type === "HOLIDAY_HOMEWORK" && task.partsDone != null) {
    return task.totalParts != null
      ? `${task.partsDone} / ${task.totalParts} parts`
      : `${task.partsDone} parts`;
  }
  return friendlyStatus(task.status);
}

export function StudentReportView({
  report,
  showParentContact = false,
}: {
  report: StudentReport;
  showParentContact?: boolean;
}) {
  const progress = describeStudentProgress(report.tasks);

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--muted)]">
        {report.className} · {report.academicYear}
        {showParentContact
          ? ` · ${phoneLabel(report.student.parentContact)}`
          : ""}
      </p>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ["Attendance", pct(progress.attendancePct)],
          ["Homework", pct(progress.homeworkPct)],
          ["Notebook", pct(progress.notebookPct)],
          [
            "Test avg",
            progress.weeklyTestAvgMarks != null
              ? String(progress.weeklyTestAvgMarks)
              : "—",
          ],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl bg-[var(--surface)] px-3 py-3 shadow-sm"
          >
            <dt className="text-xs text-[var(--muted)]">{label}</dt>
            <dd className="mt-0.5 text-xl font-semibold tabular-nums text-[var(--navy)]">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <Section
        title="Attendance"
        summary={`${progress.attendancePresent} present · ${progress.attendanceAbsent} absent · ${progress.attendanceMarked} marked`}
        empty={progress.attendance.length === 0}
      >
        {progress.attendance.map((task) => (
          <TaskRow key={task.taskId} task={task} />
        ))}
      </Section>

      <Section
        title="Homework"
        summary={`${progress.homeworkAssigned} assigned · ${progress.homeworkDone} done · ${progress.homeworkNotDone} not done · ${progress.homeworkIncomplete} incomplete · ${progress.homeworkPending} pending`}
        empty={progress.homework.length === 0}
      >
        {progress.homework.map((task) => (
          <TaskRow key={task.taskId} task={task} showDue />
        ))}
      </Section>

      <Section
        title="Notebook"
        summary={`${progress.notebookChecked} checked · ${progress.notebookNotChecked} not checked · ${progress.notebookIncomplete} incomplete · ${progress.notebookPending} pending · last check ${progress.lastNotebookCheckOn ?? "—"}`}
        empty={progress.notebook.length === 0}
      >
        {progress.notebook.map((task) => (
          <TaskRow key={task.taskId} task={task} />
        ))}
      </Section>

      <Section
        title="Weekly tests"
        summary={
          progress.weeklyTestCount === 0
            ? "No tests in this window"
            : `${progress.weeklyTestCount} test${progress.weeklyTestCount === 1 ? "" : "s"} · average ${progress.weeklyTestAvgMarks ?? "—"}`
        }
        empty={progress.tests.length === 0}
      >
        {progress.tests.map((task) => (
          <TaskRow key={task.taskId} task={task} />
        ))}
      </Section>

      {progress.holiday.length > 0 && (
        <Section title="Holiday homework" summary="Parts already recorded" empty={false}>
          {progress.holiday.map((task) => (
            <TaskRow key={task.taskId} task={task} />
          ))}
        </Section>
      )}
    </div>
  );
}

function Section({
  title,
  summary,
  empty,
  children,
}: {
  title: string;
  summary: string;
  empty: boolean;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl bg-[var(--surface)] px-4 py-3 shadow-sm">
      <h2 className="text-base font-semibold text-[var(--navy)]">{title}</h2>
      <p className="mt-1 text-sm text-[var(--muted)]">{summary}</p>
      {empty ? (
        <p className="mt-3 text-sm text-[var(--muted)]">
          Nothing marked in this window.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">{children}</ul>
      )}
    </section>
  );
}

function TaskRow({
  task,
  showDue = false,
}: {
  task: StudentReportTask;
  showDue?: boolean;
}) {
  return (
    <li className="flex items-start justify-between gap-3 border-t border-[var(--shell-border)] pt-2">
      <div className="min-w-0">
        <p className="font-medium">{task.title}</p>
        <p className="mt-0.5 text-sm text-[var(--muted)]">
          {describeKolkataDay(task.assignedOn).label}
          {showDue ? ` · due ${describeKolkataDay(task.dueOn).label}` : ""}
        </p>
        {task.remark && (
          <p className="mt-1 text-sm text-[var(--ink)]">{task.remark}</p>
        )}
      </div>
      <span className="shrink-0 rounded-lg bg-[var(--ink)]/10 px-2 py-1 text-xs font-medium">
        {resultLabel(task)}
      </span>
    </li>
  );
}
