import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  canCreateClass,
  canManageSchool,
  classSchema,
  describeKolkataDay,
  friendlyTaskType,
  homeResponseSchema,
  schoolSchema,
  type HomeClassCard,
  type SchoolDto,
} from "@classroom-tracker/shared";
import { z } from "zod";
import { ApiError, apiFetch } from "../api";
import { useAuth } from "../auth";
import { Breadcrumbs } from "../components/Breadcrumbs";
import {
  lastVisitedHref,
  readLastVisited,
  type LastVisited,
} from "../lastVisited";

const schoolsSchema = z.array(schoolSchema);

export function ClassesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [schoolId, setSchoolId] = useState("");
  const [name, setName] = useState("");
  const [academicYear, setAcademicYear] = useState("2025-26");
  const [subjectName, setSubjectName] = useState("General");
  const [formError, setFormError] = useState<string | null>(null);

  const homeQuery = useQuery({
    queryKey: ["home"],
    queryFn: async () =>
      homeResponseSchema.parse(await apiFetch<unknown>("/home")),
  });

  const schoolsQuery = useQuery({
    queryKey: ["schools"],
    queryFn: async () =>
      schoolsSchema.parse(await apiFetch<unknown>("/schools")),
  });

  const schools = schoolsQuery.data ?? [];
  const home = homeQuery.data;
  const classes = home?.classes ?? [];
  const lookback = home?.defaultersDays ?? 7;

  const continueVisit = useMemo((): LastVisited | null => {
    const last = readLastVisited();
    if (!last || classes.length === 0) return null;
    const stillAssigned = classes.some((c) => c.id === last.classId);
    return stillAssigned ? last : null;
  }, [classes]);

  const continueClassName =
    continueVisit?.className ??
    classes.find((c) => c.id === continueVisit?.classId)?.name ??
    "class";

  useEffect(() => {
    if (schools.length === 1 && !schoolId) {
      setSchoolId(schools[0]!.id);
    }
  }, [schools, schoolId]);

  const createClass = useMutation({
    mutationFn: async () => {
      const created = await apiFetch<unknown>("/classes", {
        method: "POST",
        body: JSON.stringify({
          schoolId,
          name: name.trim(),
          academicYear: academicYear.trim(),
          subjectName: subjectName.trim() || "General",
        }),
      });
      return classSchema.parse(created);
    },
    onSuccess: async (classroom) => {
      setName("");
      setFormError(null);
      setShowForm(false);
      await queryClient.invalidateQueries({ queryKey: ["home"] });
      await queryClient.invalidateQueries({ queryKey: ["classes"] });
      void navigate(`/classes/${classroom.id}/students?import=1`);
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiError ? err.message : "Could not create class",
      );
    },
  });

  function onCreateSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (!schoolId) {
      setFormError("Pick a school first.");
      return;
    }
    createClass.mutate();
  }

  return (
    <div className="mx-auto max-w-6xl">
      <Breadcrumbs
        items={[
          { label: user && canManageSchool(user.role) ? "Home" : "Dashboard", to: "/" },
          { label: user && canManageSchool(user.role) ? "Classes" : "My Classes" },
        ]}
      />
      <header className="border-b border-[var(--shell-border)] pb-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              Module
            </p>
            <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-[var(--navy)]">
              {user && canManageSchool(user.role) ? "Classes" : "My Classes"}
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {user && canManageSchool(user.role)
                ? "Register of classes you can access."
                : "Register of classes assigned to you."}
              {home?.today
                ? ` · ${describeKolkataDay(home.today).longLabel}`
                : ""}
            </p>
          </div>
          {user && canCreateClass(user.role) && schools.length > 0 && (
            <button
              type="button"
              onClick={() => setShowForm((open) => !open)}
              className="min-h-11 rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-white"
            >
              {showForm ? "Hide form" : "+ New class"}
            </button>
          )}
        </div>
      </header>

      {homeQuery.isPending && (
        <p className="mt-8 text-[var(--muted)]">Loading class register…</p>
      )}
      {homeQuery.isError && (
        <p className="mt-8 text-red-700">Could not load classes.</p>
      )}

      {continueVisit && (
        <Link
          to={lastVisitedHref(continueVisit)}
          className="mt-5 flex min-h-11 items-center justify-between gap-3 rounded-md border border-[var(--accent)] bg-[var(--surface)] px-4 py-2 text-sm"
        >
          <span className="min-w-0 truncate">
            <span className="font-semibold text-[var(--accent)]">Continue:</span>{" "}
            {continueClassName}
            {continueVisit.path === "grid" && continueVisit.type
              ? ` · ${friendlyTaskType(continueVisit.type)}`
              : continueVisit.path === "students"
                ? " · Students"
                : continueVisit.path === "defaulters"
                  ? " · Defaulters"
                  : " · Marking sheet"}
          </span>
          <span className="shrink-0 font-medium text-[var(--accent)]">
            Open →
          </span>
        </Link>
      )}

      {user && canCreateClass(user.role) && showForm && schools.length > 0 && (
        <form
          onSubmit={onCreateSubmit}
          className="mt-5 space-y-3 rounded-md border border-[var(--shell-border)] bg-[var(--surface)] p-4"
        >
          <h2 className="text-base font-semibold text-[var(--ink)]">
            New class
          </h2>
          {schools.length > 1 ? (
            <label className="block text-sm">
              <span className="text-[var(--muted)]">School</span>
              <select
                className="mt-1 w-full rounded-md border border-[var(--shell-border)] px-3 py-2.5 text-base"
                value={schoolId}
                onChange={(e) => setSchoolId(e.target.value)}
                required
              >
                <option value="">Select school</option>
                {schools.map((school: SchoolDto) => (
                  <option key={school.id} value={school.id}>
                    {school.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              School: {schools[0]?.name}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-sm">
              <span className="text-[var(--muted)]">Class name</span>
              <input
                className="mt-1 w-full rounded-md border border-[var(--shell-border)] px-3 py-2.5 text-base"
                placeholder="e.g. 9-A"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={50}
              />
            </label>
            <label className="block text-sm">
              <span className="text-[var(--muted)]">Academic year</span>
              <input
                className="mt-1 w-full rounded-md border border-[var(--shell-border)] px-3 py-2.5 text-base"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                required
                maxLength={20}
              />
            </label>
            <label className="block text-sm">
              <span className="text-[var(--muted)]">Subject</span>
              <input
                className="mt-1 w-full rounded-md border border-[var(--shell-border)] px-3 py-2.5 text-base"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                maxLength={100}
              />
            </label>
          </div>
          {formError && <p className="text-sm text-red-700">{formError}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={createClass.isPending}
              className="min-h-11 rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-white disabled:opacity-60"
            >
              {createClass.isPending ? "Creating…" : "Create class"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setFormError(null);
              }}
              className="min-h-11 rounded-md px-3 text-sm text-[var(--muted)] underline"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!homeQuery.isPending && classes.length > 0 && (
        <div className="mt-5 overflow-x-auto rounded-md border border-[var(--shell-border)] bg-[var(--surface)]">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-[var(--shell-border)] bg-[var(--shell-table-head)] text-xs uppercase tracking-wide text-[var(--muted)]">
              <tr>
                <th className="px-3 py-2.5 font-medium">Class</th>
                <th className="px-3 py-2.5 font-medium">Year</th>
                <th className="px-3 py-2.5 font-medium">Strength</th>
                <th className="px-3 py-2.5 font-medium">Pending</th>
                <th className="px-3 py-2.5 font-medium">Present ({lookback}d)</th>
                <th className="px-3 py-2.5 font-medium">HW done ({lookback}d)</th>
                <th className="px-3 py-2.5 font-medium">Defaulters</th>
                <th className="px-3 py-2.5 font-medium">Today&apos;s tasks</th>
                <th className="px-3 py-2.5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {classes.map((classroom: HomeClassCard) => (
                <tr
                  key={classroom.id}
                  className="border-b border-[var(--shell-border)] align-top last:border-0"
                >
                  <td className="px-3 py-3 font-semibold text-[var(--ink)]">
                    {classroom.name}
                  </td>
                  <td className="px-3 py-3 text-[var(--muted)]">
                    {classroom.academicYear}
                  </td>
                  <td className="px-3 py-3 tabular-nums">
                    {classroom.studentCount}
                  </td>
                  <td className="px-3 py-3 tabular-nums">
                    {classroom.pendingTodayCount}
                  </td>
                  <td className="px-3 py-3 tabular-nums">
                    {classroom.attendancePresentPct == null
                      ? "—"
                      : `${classroom.attendancePresentPct}%`}
                  </td>
                  <td className="px-3 py-3 tabular-nums">
                    {classroom.homeworkDonePct == null
                      ? "—"
                      : `${classroom.homeworkDonePct}%`}
                  </td>
                  <td className="px-3 py-3">
                    <span className="tabular-nums">
                      {classroom.defaulterCount}
                    </span>
                    {classroom.topDefaulters.length > 0 && (
                      <ul className="mt-1 space-y-0.5 text-xs text-[var(--muted)]">
                        {classroom.topDefaulters.map((student) => (
                          <li key={student.studentId}>
                            <Link
                              to={`/classes/${classroom.id}/students/${student.studentId}/report`}
                              className="text-[var(--accent)] underline"
                            >
                              #{student.rollNumber} {student.name} (
                              {student.missCount})
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                  <td className="px-3 py-3 text-[var(--muted)]">
                    {classroom.todayTasks.length === 0 ? (
                      "None"
                    ) : (
                      <ul className="space-y-0.5">
                        {classroom.todayTasks.map((task) => (
                          <li key={task.id} className="truncate">
                            {friendlyTaskType(task.type)} · {task.title} (
                            {task.pendingCount}/{task.total})
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex min-w-[11rem] flex-col gap-1.5">
                      <Link
                        to={`/classes/${classroom.id}/grid`}
                        className="flex min-h-9 items-center justify-center rounded-md bg-[var(--accent)] text-xs font-medium text-white"
                      >
                        Marking sheet
                      </Link>
                      <div className="grid grid-cols-2 gap-1.5">
                        <Link
                          to={`/classes/${classroom.id}/grid?type=ATTENDANCE`}
                          className="flex min-h-9 items-center justify-center rounded-md border border-[var(--shell-border)] text-xs font-medium text-[var(--ink)]"
                        >
                          Attendance
                        </Link>
                        <Link
                          to={`/classes/${classroom.id}/students`}
                          className="flex min-h-9 items-center justify-center rounded-md border border-[var(--shell-border)] text-xs font-medium text-[var(--ink)]"
                        >
                          Students
                        </Link>
                      </div>
                      <Link
                        to={`/classes/${classroom.id}/defaulters`}
                        className="flex min-h-9 items-center justify-center rounded-md border border-[var(--shell-border)] text-xs font-medium text-[var(--ink)]"
                      >
                        Defaulters
                        {classroom.defaulterCount > 0
                          ? ` (${classroom.defaulterCount})`
                          : ""}
                      </Link>
                      <Link
                        to={`/classes/${classroom.id}/report`}
                        className="flex min-h-9 items-center justify-center rounded-md border border-[var(--shell-border)] text-xs font-medium text-[var(--ink)]"
                      >
                        Class report
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!homeQuery.isPending &&
        !schoolsQuery.isPending &&
        classes.length === 0 &&
        schools.length === 0 && (
          <div className="mt-6 space-y-2 rounded-md border border-[var(--shell-border)] bg-[var(--surface)] px-4 py-4 text-sm text-[var(--muted)]">
            <p className="font-medium text-[var(--ink)]">No school yet</p>
            <p>
              Ask your school admin to invite{" "}
              <span className="font-medium text-[var(--ink)]">{user?.email}</span>
              .
            </p>
          </div>
        )}

      {!homeQuery.isPending && classes.length === 0 && schools.length > 0 && (
        <p className="mt-6 rounded-md border border-[var(--shell-border)] bg-[var(--surface)] px-4 py-4 text-sm text-[var(--muted)]">
          {user && canCreateClass(user.role)
            ? "No classes in the register yet. Use + New class, then import the roster. For teachers to see a class, assign them under School Admin."
            : "No classes assigned yet. Ask your school admin to create a class and assign you."}
        </p>
      )}
    </div>
  );
}
