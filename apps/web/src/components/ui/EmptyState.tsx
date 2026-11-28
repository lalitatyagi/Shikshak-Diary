export function EmptyState({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--shell-border)] bg-[var(--shell-table-head)] px-4 py-6 text-sm">
      <p className="font-medium text-[var(--ink)]">{title}</p>
      <p className="mt-1 text-[var(--muted)]">{body}</p>
    </div>
  );
}
