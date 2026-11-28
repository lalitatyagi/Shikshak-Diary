import { useAuth } from "../auth";

function roleLabel(role: string): string {
  switch (role) {
    case "ADMIN":
      return "Administrator";
    case "CLASS_TEACHER":
      return "Class teacher";
    case "TEACHER":
      return "Teacher";
    case "PARENT":
      return "Parent";
    default:
      return role;
  }
}

export function SettingsPage() {
  const { user, logout } = useAuth();

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-[28px] font-semibold tracking-tight text-[var(--navy)]">
        Settings
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Signed-in profile from your account. School-wide notification settings are not available yet.
      </p>
      <section className="panel mt-6 space-y-3 p-5 text-sm">
        <div>
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Name</p>
          <p className="mt-1 font-medium">{user?.name ?? "—"}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Email</p>
          <p className="mt-1 font-medium">{user?.email ?? "—"}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Role</p>
          <p className="mt-1 font-medium">{user ? roleLabel(user.role) : "—"}</p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="mt-2 min-h-11 rounded-xl border border-[var(--shell-border)] px-4 text-sm font-medium text-[var(--danger)]"
        >
          Log out
        </button>
      </section>
    </div>
  );
}
