import { useQueries } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  classGridSchema,
  describeKolkataDay,
  friendlyTaskType,
  type ClassGridDto,
  type TaskType,
} from "@classroom-tracker/shared";
import { apiFetch } from "../api";
import {
  buildMonthCells,
  monthLabel,
  shiftMonth,
} from "../calendarMonth";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
import { Skeleton } from "../components/ui/Skeleton";
import { useHome } from "../hooks/useHome";

type CalendarTask = {
  id: string;
  classId: string;
  className: string;
  title: string;
  type: TaskType;
  assignedOn: string;
  pendingCount: number;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

function pendingCount(grid: ClassGridDto, taskId: string): number {
  return grid.statuses.filter(
    (row) => row.taskId === taskId && row.status === "PENDING",
  ).length;
}

function tasksFromGrid(grid: ClassGridDto): CalendarTask[] {
  return grid.tasks.map((task) => ({
    id: task.id,
    classId: grid.class.id,
    className: grid.class.name,
    title: task.title,
    type: task.type,
    assignedOn: task.assignedOn,
    pendingCount: pendingCount(grid, task.id),
  }));
}

function typeTone(type: TaskType): string {
  switch (type) {
    case "ATTENDANCE":
      return "bg-sky-100 text-sky-800";
    case "NOTEBOOK_CHECK":
      return "bg-amber-100 text-amber-900";
    case "WEEKLY_TEST":
      return "bg-violet-100 text-violet-800";
    case "HOLIDAY_HOMEWORK":
      return "bg-orange-100 text-orange-900";
    default:
      return "bg-teal-100 text-teal-900";
  }
}

export function CalendarPage() {
  const homeQuery = useHome();
  const home = homeQuery.data;
  const today = home?.today;
  const classes = home?.classes ?? [];

  const [view, setView] = useState<{ year: number; month: number } | null>(
    null,
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => {
    if (!today || view) return;
    setView({
      year: Number(today.slice(0, 4)),
      month: Number(today.slice(5, 7)),
    });
    setSelectedDate(today);
  }, [today, view]);

  const gridQueries = useQueries({
    queries: classes.map((classroom) => ({
      queryKey: ["grid", classroom.id],
      queryFn: async () =>
        classGridSchema.parse(
          await apiFetch<unknown>(`/classes/${classroom.id}/grid`),
        ),
    })),
  });

  const gridsPending = gridQueries.some((query) => query.isPending);
  const gridsError = gridQueries.some((query) => query.isError);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, CalendarTask[]>();
    for (const query of gridQueries) {
      if (!query.data) continue;
      for (const task of tasksFromGrid(query.data)) {
        const list = map.get(task.assignedOn) ?? [];
        list.push(task);
        map.set(task.assignedOn, list);
      }
    }
    return map;
  }, [gridQueries]);

  const cells = view ? buildMonthCells(view.year, view.month) : [];
  const selectedTasks = selectedDate ? (tasksByDate.get(selectedDate) ?? []) : [];
  const selectedLabel = selectedDate
    ? describeKolkataDay(selectedDate).longLabel
    : "";
  const firstClass = classes[0];

  function goMonth(delta: number) {
    if (!view) return;
    const next = shiftMonth(view.year, view.month, delta);
    setView(next);
    const nextSelected =
      today &&
      Number(today.slice(0, 4)) === next.year &&
      Number(today.slice(5, 7)) === next.month
        ? today
        : `${next.year}-${String(next.month).padStart(2, "0")}-01`;
    setSelectedDate(nextSelected);
  }

  function goToday() {
    if (!today) return;
    setView({
      year: Number(today.slice(0, 4)),
      month: Number(today.slice(5, 7)),
    });
    setSelectedDate(today);
  }

  return (
    <div className="flex min-h-[calc(100vh-7.5rem)] flex-col">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[var(--navy)]">
            Academic calendar
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {selectedLabel || "Class work by day"}
          </p>
        </div>
        {view && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => goMonth(-1)}
              className="min-h-11 rounded-xl border border-[var(--shell-border)] bg-white px-3 text-sm font-medium"
            >
              Previous
            </button>
            <p className="min-w-40 text-center text-sm font-semibold text-[var(--navy)]">
              {monthLabel(view.year, view.month)}
            </p>
            <button
              type="button"
              onClick={() => goMonth(1)}
              className="min-h-11 rounded-xl border border-[var(--shell-border)] bg-white px-3 text-sm font-medium"
            >
              Next
            </button>
            <button
              type="button"
              onClick={goToday}
              className="min-h-11 rounded-xl bg-[var(--accent)] px-3 text-sm font-medium text-white"
            >
              Today
            </button>
          </div>
        )}
      </header>

      {(homeQuery.isPending || (home && gridsPending)) && (
        <Skeleton className="min-h-[28rem] flex-1" />
      )}
      {(homeQuery.isError || gridsError) && (
        <ErrorState message="Could not load the calendar." />
      )}

      {view && today && !homeQuery.isPending && !gridsPending && !gridsError && (
        <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <section className="panel flex min-h-[28rem] flex-col p-3 sm:p-4">
            <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-medium text-[var(--muted)]">
              {WEEKDAYS.map((day) => (
                <span key={day} className="py-1">
                  {day}
                </span>
              ))}
            </div>
            <div className="grid flex-1 grid-cols-7 gap-1">
              {cells.map((cell) => {
                const dayTasks = tasksByDate.get(cell.date) ?? [];
                const isToday = cell.date === today;
                const isSelected = cell.date === selectedDate;
                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => {
                      setSelectedDate(cell.date);
                      if (!cell.inMonth) {
                        setView({
                          year: Number(cell.date.slice(0, 4)),
                          month: Number(cell.date.slice(5, 7)),
                        });
                      }
                    }}
                    aria-pressed={isSelected}
                    aria-label={describeKolkataDay(cell.date).longLabel}
                    className={[
                      "flex min-h-14 flex-col rounded-xl border p-1.5 text-left sm:min-h-[5.5rem] sm:p-2",
                      cell.inMonth
                        ? "border-[var(--shell-border)] bg-white"
                        : "border-transparent bg-slate-50 text-[var(--muted)]",
                      isSelected
                        ? "ring-2 ring-[var(--accent)]"
                        : "hover:border-[var(--accent)]",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "inline-flex h-7 w-7 items-center justify-center rounded-lg text-sm font-semibold",
                        isToday
                          ? "bg-[var(--accent)] text-white"
                          : "text-[var(--ink)]",
                      ].join(" ")}
                    >
                      {cell.dayOfMonth}
                    </span>
                    <span className="mt-1 hidden min-h-0 flex-1 flex-col gap-1 overflow-hidden sm:flex">
                      {dayTasks.slice(0, 2).map((task) => (
                        <span
                          key={task.id}
                          className={`truncate rounded-md px-1.5 py-0.5 text-[11px] font-medium ${typeTone(task.type)}`}
                        >
                          {task.title}
                        </span>
                      ))}
                      {dayTasks.length > 2 && (
                        <span className="text-[11px] text-[var(--muted)]">
                          +{dayTasks.length - 2} more
                        </span>
                      )}
                    </span>
                    {dayTasks.length > 0 && (
                      <span className="mt-auto flex gap-0.5 sm:hidden">
                        {dayTasks.slice(0, 3).map((task) => (
                          <span
                            key={task.id}
                            className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                          />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <aside className="panel flex min-h-[16rem] flex-col p-4">
            <h2 className="text-base font-semibold text-[var(--ink)]">
              {selectedDate === today ? "Today’s class work" : "Class work"}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">{selectedLabel}</p>
            <div className="mt-4 flex-1">
              {selectedTasks.length === 0 ? (
                <EmptyState
                  title="No class work on this day"
                  body="Open the marking sheet to add homework, a notebook check, or attendance."
                />
              ) : (
                <ul className="space-y-2">
                  {selectedTasks.map((task) => (
                    <li key={task.id}>
                      <Link
                        to={`/classes/${task.classId}/grid?type=${task.type}`}
                        className="flex items-start justify-between gap-3 rounded-xl border border-[var(--shell-border)] px-3 py-3 text-sm hover:border-[var(--accent)]"
                      >
                        <span>
                          <span className="block font-medium">{task.title}</span>
                          <span className="text-xs text-[var(--muted)]">
                            {task.className} · {friendlyTaskType(task.type)}
                          </span>
                        </span>
                        <span className="shrink-0 tabular-nums text-[var(--accent)]">
                          {task.pendingCount} pending
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {firstClass && (
              <Link
                to={`/classes/${firstClass.id}/grid`}
                className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent)] px-3 text-sm font-medium text-white"
              >
                Open {firstClass.name} marking sheet
              </Link>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
