import { Link } from "react-router-dom";
import { useHome } from "../hooks/useHome";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
import { Skeleton } from "../components/ui/Skeleton";

export function NotificationsPage() {
  const homeQuery = useHome();
  const classes = homeQuery.data?.classes ?? [];
  const items = classes.flatMap((classroom) => {
    const rows: Array<{ id: string; title: string; body: string; to: string }> = [];
    if (classroom.pendingTodayCount > 0) {
      rows.push({
        id: `${classroom.id}-pending`,
        title: `${classroom.pendingTodayCount} pending marks in ${classroom.name}`,
        body: "Open the marking sheet to finish today’s statuses.",
        to: `/classes/${classroom.id}/grid`,
      });
    }
    for (const student of classroom.topDefaulters) {
      rows.push({
        id: `${classroom.id}-${student.studentId}`,
        title: `${student.name} · ${student.missCount} misses`,
        body: `${classroom.name} · roll ${student.rollNumber}`,
        to: `/classes/${classroom.id}/defaulters`,
      });
    }
    return rows;
  });

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <h1 className="text-[28px] font-semibold tracking-tight text-[var(--navy)]">
          Notifications
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Action items derived from today’s pending marks and defaulters. There is no separate inbox yet.
        </p>
      </header>
      {homeQuery.isPending && <Skeleton className="h-32" />}
      {homeQuery.isError && <ErrorState message="Could not load attention items." />}
      {!homeQuery.isPending && items.length === 0 && (
        <EmptyState
          title="Nothing needs attention"
          body="Pending marks and defaulters will appear here when they exist."
        />
      )}
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              to={item.to}
              className="panel block px-4 py-3 hover:border-[var(--accent)]"
            >
              <p className="font-medium text-[var(--ink)]">{item.title}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">{item.body}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
