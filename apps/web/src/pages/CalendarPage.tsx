import { Link } from "react-router-dom";
import { describeKolkataDay, friendlyTaskType } from "@classroom-tracker/shared";
import { useHome } from "../hooks/useHome";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
import { Panel } from "../components/ui/Panel";
import { Skeleton } from "../components/ui/Skeleton";

export function CalendarPage() {
  const homeQuery = useHome();
  const home = homeQuery.data;
  const tasks =
    home?.classes.flatMap((classroom) =>
      classroom.todayTasks.map((task) => ({
        classId: classroom.id,
        className: classroom.name,
        task,
      })),
    ) ?? [];

  const today = home?.today;
  let cells: Array<number | null> = [];
  let label = "";
  let day = 0;
  if (today) {
    const [year, month, d] = today.split("-").map(Number);
    day = d ?? 1;
    const first = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, 1));
    const days = new Date(Date.UTC(year ?? 1970, month ?? 1, 0)).getUTCDate();
    const pad = (first.getUTCDay() + 6) % 7;
    cells = [
      ...Array.from({ length: pad }, () => null),
      ...Array.from({ length: days }, (_, i) => i + 1),
    ];
    label = first.toLocaleString("en-IN", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6">
        <h1 className="text-[28px] font-semibold tracking-tight text-[var(--navy)]">
          Academic calendar
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {today ? describeKolkataDay(today).longLabel : "Today"} · Holidays and exam events are not stored yet. Today’s assigned tasks are listed from your classes.
        </p>
      </header>
      {homeQuery.isPending && <Skeleton className="h-64" />}
      {homeQuery.isError && <ErrorState message="Could not load the calendar." />}
      {today && (
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <Panel title={label}>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-[var(--muted)]">
              {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
                <span key={d}>{d}</span>
              ))}
              {cells.map((value, index) => (
                <span
                  key={index}
                  className={[
                    "flex h-8 items-center justify-center rounded-lg text-xs",
                    value === day ? "bg-[var(--accent)] font-semibold text-white" : "",
                  ].join(" ")}
                >
                  {value ?? ""}
                </span>
              ))}
            </div>
          </Panel>
          <Panel title="Today’s assignments">
            {tasks.length === 0 ? (
              <EmptyState
                title="Nothing assigned today"
                body="Create homework or attendance from a class marking sheet."
              />
            ) : (
              <ul className="space-y-2">
                {tasks.map(({ classId, className, task }) => (
                  <li key={task.id}>
                    <Link
                      to={`/classes/${classId}/grid`}
                      className="flex justify-between rounded-xl border border-[var(--shell-border)] px-3 py-3 text-sm"
                    >
                      <span>
                        <span className="block font-medium">{task.title}</span>
                        <span className="text-xs text-[var(--muted)]">
                          {className} · {friendlyTaskType(task.type)}
                        </span>
                      </span>
                      <span className="tabular-nums text-[var(--accent)]">
                        {task.pendingCount} pending
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
