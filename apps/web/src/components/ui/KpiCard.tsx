import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function KpiCard({
  label,
  value,
  hint,
  icon,
  to,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: ReactNode;
  to: string;
}) {
  return (
    <Link
      to={to}
      className="panel flex min-h-[112px] flex-col justify-between p-4 transition-colors hover:border-[var(--accent)]"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
          {label}
        </p>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
          {icon}
        </span>
      </div>
      <div>
        <p className="text-3xl font-semibold tabular-nums tracking-tight text-[var(--ink)]">
          {value}
        </p>
        {hint ? <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p> : null}
      </div>
    </Link>
  );
}
