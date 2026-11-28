import { Link } from "react-router-dom";
import {
  BookOpenCheck,
  ClipboardCheck,
  School,
  TriangleAlert,
  Users,
} from "lucide-react";
import {
  describeKolkataDay,
  friendlyTaskType,
  summarizeHomeDashboard,
} from "@classroom-tracker/shared";
import { useAuth } from "../auth";
import { useHome } from "../hooks/useHome";
import { firstName, greetingForNow } from "../lib/greeting";
import { lastVisitedHref, readLastVisited } from "../lastVisited";
import { useMemo } from "react";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
import { KpiCard } from "../components/ui/KpiCard";
import { Panel } from "../components/ui/Panel";
import { Skeleton } from "../components/ui/Skeleton";

function MonthMini({ todayYmd }: { todayYmd: string }) {
  const [year, month, day] = todayYmd.split("-").map(Number);
  const first = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, 1));
  const days = new Date(Date.UTC(year ?? 1970, month ?? 1, 0)).getUTCDate();
  const pad = (first.getUTCDay() + 6) % 7;
  const cells: Array<number | null> = [
    ...Array.from({ length: pad }, () => null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];
  const label = first.toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <Panel
      title="Academic calendar"
      action={
        <Link to="/calendar" className="text-xs font-medium text-[var(--accent)]">
          Open
        </Link>
      }
    >
      <p className="mb-2 text-xs text-[var(--muted)]">{label}</p>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-[var(--muted)]">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
          <span key={d}>{d}</span>
        ))}
        {cells.map((value, index) => (
          <span
            key={index}
            className={[
              "flex h-8 items-center justify-center rounded-lg text-xs",
              value === day
                ? "bg-[var(--accent)] font-semibold text-white"
                : "text-[var(--ink)]",
            ].join(" ")}
          >
            {value ?? ""}
          </span>
        ))}
      </div>
    </Panel>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const homeQuery = useHome();
  const home = homeQuery.data;
  const classes = home?.classes ?? [];
  const kpis = home ? summarizeHomeDashboard(home) : null;
  const first = classes[0];
  const todayTasks = classes.flatMap((classroom) =>
    classroom.todayTasks.map((task) => ({
      classId: classroom.id,
      className: classroom.name,
      task,
    })),
  );
  const attention = classes.flatMap((classroom) =>
    classroom.topDefaulters.map((student) => ({
      classId: classroom.id,
      className: classroom.name,
      student,
    })),
  );
  const scoredAttendance = classes
    .map((c) => c.attendancePresentPct)
    .filter((v): v is number => v != null);
  const scoredHomework = classes
    .map((c) => c.homeworkDonePct)
    .filter((v): v is number => v != null);
  const attendanceAvg =
    scoredAttendance.length === 0
      ? null
      : Math.round(
          scoredAttendance.reduce((sum, v) => sum + v, 0) / scoredAttendance.length,
        );
  const homeworkAvg =
    scoredHomework.length === 0
      ? null
      : Math.round(scoredHomework.reduce((sum, v) => sum + v, 0) / scoredHomework.length);

  const continueVisit = useMemo(() => {
    const last = readLastVisited();
    if (!last || !classes.some((c) => c.id === last.classId)) return null;
    return last;
  }, [classes]);

  const markHref = first ? `/classes/${first.id}/grid` : "/classes";
  const attendanceHref = first
    ? `/classes/${first.id}/grid?type=ATTENDANCE`
    : "/classes";
  const homeworkHref = first
    ? `/classes/${first.id}/grid?type=DAILY_HOMEWORK`
    : "/classes";

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[var(--muted)]">
            {home?.today ? describeKolkataDay(home.today).longLabel : "Today"}
          </p>
          <h1 className="mt-1 text-[32px] font-semibold tracking-tight text-[var(--navy)]">
            {greetingForNow()}, {firstName(user?.name)}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {kpis && kpis.pendingTodayCount > 0
              ? `${kpis.pendingTodayCount} marks are still pending across your classes.`
              : "Your classes are up to date for today’s pending marks."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={attendanceHref}
            className="inline-flex min-h-11 items-center rounded-xl border border-[var(--shell-border)] bg-white px-3 text-sm font-medium"
          >
            Mark attendance
          </Link>
          <Link
            to={homeworkHref}
            className="inline-flex min-h-11 items-center rounded-xl border border-[var(--shell-border)] bg-white px-3 text-sm font-medium"
          >
            Assign homework
          </Link>
          <Link
            to={markHref}
            className="inline-flex min-h-11 items-center rounded-xl bg-[var(--accent)] px-3 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            Open marking sheet
          </Link>
        </div>
      </header>

      {homeQuery.isPending && (
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Skeleton />
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      )}
      {homeQuery.isError && (
        <div className="mt-6">
          <ErrorState message="Could not load the dashboard." />
        </div>
      )}

      {kpis && (
        <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Summary">
          <KpiCard
            label="Total students"
            value={kpis.studentCount}
            hint="Across assigned classes"
            icon={<Users size={18} />}
            to="/students"
          />
          <KpiCard
            label="Assigned classes"
            value={kpis.classCount}
            hint="Open My Classes"
            icon={<School size={18} />}
            to="/classes"
          />
          <KpiCard
            label="Pending marks"
            value={kpis.pendingTodayCount}
            hint="Today’s open statuses"
            icon={<ClipboardCheck size={18} />}
            to="/marking"
          />
          <KpiCard
            label={`Defaulters (${home?.defaultersDays ?? 7}d)`}
            value={kpis.defaulterCount}
            hint="Needs follow-up"
            icon={<TriangleAlert size={18} />}
            to="/defaulters"
          />
        </section>
      )}

      {continueVisit && (
        <Link
          to={lastVisitedHref(continueVisit)}
          className="mt-4 flex min-h-12 items-center justify-between rounded-2xl bg-[var(--navy)] px-4 text-sm text-white"
        >
          <span>Continue last session · {continueVisit.className}</span>
          <span>Open</span>
        </Link>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.9fr]">
        <div className="space-y-4">
          <Panel title="Today’s tasks">
            {todayTasks.length === 0 ? (
              <EmptyState
                title="No tasks assigned today"
                body="Open the marking sheet to take attendance or create today’s homework."
              />
            ) : (
              <ul className="space-y-2">
                {todayTasks.map(({ classId, className, task }) => (
                  <li key={task.id}>
                    <Link
                      to={`/classes/${classId}/grid`}
                      className="flex items-center justify-between rounded-xl border border-[var(--shell-border)] px-3 py-3 hover:border-[var(--accent)]"
                    >
                      <span>
                        <span className="block font-medium">{task.title}</span>
                        <span className="text-xs text-[var(--muted)]">
                          {className} · {friendlyTaskType(task.type)}
                        </span>
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-[var(--accent)]">
                        {task.pendingCount}/{task.total}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Attendance overview">
            {attendanceAvg == null ? (
              <EmptyState
                title="No attendance scored yet"
                body="Present percentage appears after attendance is marked in the lookback window."
              />
            ) : (
              <p className="text-3xl font-semibold tabular-nums text-[var(--ink)]">
                {attendanceAvg}%
                <span className="ml-2 text-sm font-normal text-[var(--muted)]">
                  present across scored classes
                </span>
              </p>
            )}
          </Panel>
          <Panel title="Homework snapshot">
            {homeworkAvg == null ? (
              <EmptyState
                title="No scored homework yet"
                body="Done percentage appears after daily homework is marked done or not done."
              />
            ) : (
              <p className="text-3xl font-semibold tabular-nums">
                {homeworkAvg}%
                <span className="ml-2 text-sm font-normal text-[var(--muted)]">
                  done across scored classes
                </span>
              </p>
            )}
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel title="Homework progress">
            {homeworkAvg == null ? (
              <EmptyState
                title="Nothing to chart"
                body="A progress ring is shown only when scored homework exists."
              />
            ) : (
              <div className="relative grid w-fit place-items-center">
                <div className="donut" style={{ ["--value" as string]: homeworkAvg }} />
                <div className="donut-label">
                  <p className="text-2xl font-semibold">{homeworkAvg}%</p>
                  <p className="text-[11px] text-[var(--muted)]">done</p>
                </div>
              </div>
            )}
          </Panel>
          <Panel title="Students requiring attention">
            {attention.length === 0 ? (
              <EmptyState
                title="No defaulters in the window"
                body="Students with repeated misses will show up here."
              />
            ) : (
              <ul className="space-y-2">
                {attention.map(({ classId, className, student }) => (
                  <li key={`${classId}-${student.studentId}`}>
                    <Link
                      to={`/classes/${classId}/students/${student.studentId}/report`}
                      className="flex items-center justify-between rounded-xl px-1 py-2 hover:bg-slate-50"
                    >
                      <span>
                        <span className="block font-medium">{student.name}</span>
                        <span className="text-xs text-[var(--muted)]">
                          {className} · Roll {student.rollNumber}
                        </span>
                      </span>
                      <span className="text-xs font-semibold text-[var(--warn-ink)]">
                        {student.missCount} misses
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Today’s deadlines">
            {todayTasks.length === 0 ? (
              <EmptyState
                title="No deadlines today"
                body="Tasks assigned for today will list here."
              />
            ) : (
              <ul className="space-y-2 text-sm">
                {todayTasks.map(({ className, task }) => (
                  <li key={`due-${task.id}`} className="flex justify-between gap-3">
                    <span className="truncate">{task.title}</span>
                    <span className="shrink-0 text-[var(--muted)]">{className}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          {home?.today ? <MonthMini todayYmd={home.today} /> : null}
          <Link
            to={markHref}
            className="flex items-center gap-2 text-sm font-medium text-[var(--accent)]"
          >
            <BookOpenCheck size={16} />
            Jump to marking
          </Link>
        </div>
      </div>
    </div>
  );
}
