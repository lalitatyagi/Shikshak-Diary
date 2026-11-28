import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  canManageSchool,
  classReportSchema,
  DEFAULT_REPORT_DAYS,
} from "@classroom-tracker/shared";
import { apiDownload, apiFetch } from "../api";
import { useAuth } from "../auth";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { useQuery } from "@tanstack/react-query";

const DAY_OPTIONS = [7, 14, 30, 90] as const;

function pct(value: number | null): string {
  return value == null ? "—" : `${value}%`;
}

function marks(value: number | null): string {
  return value == null ? "—" : String(value);
}

export function ClassReportPage() {
  const { classId = "" } = useParams();
  const { user } = useAuth();
  const isAdmin = user ? canManageSchool(user.role) : false;
  const [searchParams, setSearchParams] = useSearchParams();
  const [exportError, setExportError] = useState<string | null>(null);

  const daysParam = Number(searchParams.get("days"));
  const days =
    Number.isInteger(daysParam) && daysParam >= 1 && daysParam <= 365
      ? daysParam
      : DEFAULT_REPORT_DAYS;

  const reportQuery = useQuery({
    queryKey: ["class-report", classId, days],
    enabled: Boolean(classId),
    queryFn: async () =>
      classReportSchema.parse(
        await apiFetch<unknown>(`/classes/${classId}/report?days=${days}`),
      ),
  });

  const report = reportQuery.data;

  async function downloadCsv() {
    setExportError(null);
    try {
      await apiDownload(
        `/classes/${classId}/report.csv?days=${days}`,
        "class-report.csv",
      );
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : "Could not download CSV",
      );
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="no-print">
        <Breadcrumbs
          items={[
            { label: isAdmin ? "Home" : "Dashboard", to: "/" },
            { label: isAdmin ? "Classes" : "My Classes", to: "/classes" },
            { label: report ? `${report.className} report` : "Class report" },
          ]}
        />
      </div>
      <header className="mb-4">
        <div className="no-print flex justify-end gap-3">
          <Link
            to={`/classes/${classId}/students`}
            className="text-sm font-medium text-[var(--accent)] underline"
          >
            Students
          </Link>
          <Link
            to={`/classes/${classId}/grid`}
            className="text-sm font-medium text-[var(--accent)] underline"
          >
            Marking sheet
          </Link>
        </div>
        <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-[var(--navy)]">
          {report ? `${report.className} progress` : "Class report"}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Last {days} days
          {report ? ` (${report.fromDate} → ${report.toDate})` : ""}. A dash
          means that column has not been marked yet.
        </p>
      </header>

      <div className="no-print mb-4 flex gap-2">
        {DAY_OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setSearchParams({ days: String(option) })}
            className={`min-h-11 flex-1 rounded-lg text-sm font-medium ${
              days === option
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--surface)] text-[var(--ink)] shadow-sm"
            }`}
          >
            {option}d
          </button>
        ))}
      </div>

      <div className="no-print mb-4 flex gap-2">
        <button
          type="button"
          onClick={() => void downloadCsv()}
          disabled={!report}
          className="min-h-11 flex-1 rounded-lg bg-[var(--surface)] text-sm font-medium shadow-sm disabled:opacity-50"
        >
          Download CSV
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-11 flex-1 rounded-lg bg-[var(--surface)] text-sm font-medium shadow-sm"
        >
          Print
        </button>
      </div>
      {exportError && (
        <p className="no-print mb-3 text-sm text-red-700">{exportError}</p>
      )}

      {reportQuery.isPending && (
        <p className="text-[var(--muted)]">Loading class report…</p>
      )}
      {reportQuery.isError && (
        <p className="text-red-700">Could not load the class report.</p>
      )}

      {report && (
        <>
          <dl className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {[
              ["Students", String(report.summary.studentCount)],
              ["Attendance", pct(report.summary.attendancePct)],
              ["Homework", pct(report.summary.homeworkPct)],
              ["Notebook", pct(report.summary.notebookPct)],
              ["Defaulters", String(report.summary.defaulterCount)],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl bg-[var(--surface)] px-3 py-3 shadow-sm"
              >
                <dt className="text-xs text-[var(--muted)]">{label}</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-[var(--navy)]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          {report.students.length === 0 ? (
            <p className="rounded-xl bg-[var(--surface)] px-4 py-6 text-[var(--muted)] shadow-sm">
              No students in this class yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl bg-[var(--surface)] shadow-sm">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead className="text-xs text-[var(--muted)]">
                  <tr>
                    <th className="px-3 py-3 font-medium">Roll</th>
                    <th className="px-3 py-3 font-medium">Name</th>
                    <th className="px-3 py-3 font-medium">Attendance</th>
                    <th className="px-3 py-3 font-medium">Homework</th>
                    <th className="px-3 py-3 font-medium">Notebook</th>
                    <th className="px-3 py-3 font-medium">Test avg</th>
                    <th className="px-3 py-3 font-medium">Pending</th>
                    <th className="no-print px-3 py-3 font-medium">Report</th>
                  </tr>
                </thead>
                <tbody>
                  {report.students.map((row) => (
                    <tr
                      key={row.student.id}
                      className="border-t border-[var(--shell-border)]"
                    >
                      <td className="px-3 py-3 tabular-nums text-[var(--muted)]">
                        {row.student.rollNumber}
                      </td>
                      <td className="px-3 py-3 font-medium">{row.student.name}</td>
                      <td className="px-3 py-3 tabular-nums">
                        {pct(row.attendancePct)}
                      </td>
                      <td className="px-3 py-3 tabular-nums">
                        {pct(row.homeworkPct)}
                      </td>
                      <td className="px-3 py-3 tabular-nums">
                        {pct(row.notebookPct)}
                      </td>
                      <td className="px-3 py-3 tabular-nums">
                        {marks(row.weeklyTestAvgMarks)}
                      </td>
                      <td className="px-3 py-3 tabular-nums">{row.pendingCount}</td>
                      <td className="no-print px-3 py-3">
                        <Link
                          to={`/classes/${classId}/students/${row.student.id}/report?days=${days}`}
                          className="font-medium text-[var(--accent)] underline"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
