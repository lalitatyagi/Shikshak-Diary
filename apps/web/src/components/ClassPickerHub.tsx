import { Link } from "react-router-dom";
import type { HomeClassCard } from "@classroom-tracker/shared";
import { useHome } from "../hooks/useHome";
import { EmptyState } from "./ui/EmptyState";
import { ErrorState } from "./ui/ErrorState";
import { Skeleton } from "./ui/Skeleton";

export function ClassPickerHub({
  title,
  description,
  hrefFor,
  actionLabel,
}: {
  title: string;
  description: string;
  hrefFor: (classroom: HomeClassCard) => string;
  actionLabel: string;
}) {
  const homeQuery = useHome();
  const classes = homeQuery.data?.classes ?? [];

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6">
        <h1 className="text-[28px] font-semibold tracking-tight text-[var(--ink)]">
          {title}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[var(--muted)]">{description}</p>
      </header>
      {homeQuery.isPending && <Skeleton className="h-40" />}
      {homeQuery.isError && <ErrorState message="Could not load your classes." />}
      {!homeQuery.isPending && !homeQuery.isError && classes.length === 0 && (
        <EmptyState
          title="No classes assigned"
          body="Ask your school admin to assign a class, then come back here."
        />
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {classes.map((classroom) => (
          <article key={classroom.id} className="panel p-4">
            <h2 className="text-lg font-semibold text-[var(--ink)]">{classroom.name}</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {classroom.academicYear} · {classroom.studentCount} students
            </p>
            <p className="mt-2 text-xs text-[var(--muted)]">
              Pending today {classroom.pendingTodayCount} · Defaulters{" "}
              {classroom.defaulterCount}
            </p>
            <Link
              to={hrefFor(classroom)}
              className="mt-4 flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent)] text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              {actionLabel}
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
