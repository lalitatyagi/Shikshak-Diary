import { Link } from "react-router-dom";
import { useHome } from "../hooks/useHome";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
import { Panel } from "../components/ui/Panel";
import { Skeleton } from "../components/ui/Skeleton";

export function PerformancePage() {
  const homeQuery = useHome();
  const classes = homeQuery.data?.classes ?? [];

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6">
        <h1 className="text-[28px] font-semibold tracking-tight text-[var(--navy)]">
          Performance
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Homework done and attendance present rates from your current lookback window. A dash means nothing has been scored yet.
        </p>
      </header>
      {homeQuery.isPending && <Skeleton className="h-40" />}
      {homeQuery.isError && <ErrorState message="Could not load performance." />}
      {!homeQuery.isPending && classes.length === 0 && (
        <EmptyState title="No classes" body="Assign a class to see performance." />
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {classes.map((classroom) => (
          <Panel key={classroom.id} title={classroom.name}>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-[var(--muted)]">Homework done</dt>
                <dd className="text-2xl font-semibold tabular-nums">
                  {classroom.homeworkDonePct == null
                    ? "—"
                    : `${classroom.homeworkDonePct}%`}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--muted)]">Present</dt>
                <dd className="text-2xl font-semibold tabular-nums">
                  {classroom.attendancePresentPct == null
                    ? "—"
                    : `${classroom.attendancePresentPct}%`}
                </dd>
              </div>
            </dl>
            {classroom.homeworkDonePct == null &&
              classroom.attendancePresentPct == null && (
                <p className="mt-3 text-sm text-[var(--muted)]">No scored data yet.</p>
              )}
            <div className="mt-4 flex gap-3 text-sm">
              <Link className="font-medium text-[var(--accent)]" to={`/classes/${classroom.id}/grid`}>
                Marking sheet
              </Link>
              <Link className="font-medium text-[var(--accent)]" to={`/classes/${classroom.id}/students`}>
                Students
              </Link>
              <Link className="font-medium text-[var(--accent)]" to={`/classes/${classroom.id}/report`}>
                Class report
              </Link>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}
