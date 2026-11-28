import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  canManageSchool,
  homeResponseSchema,
  type Role,
} from "@classroom-tracker/shared";
import { apiFetch } from "../api";
import { useAuth } from "../auth";
import { BackButton } from "./BackButton";

function roleLabel(role: Role): string {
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

function IconHome() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconClasses() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 5h16v4H4V5Zm0 7h10v7H4v-7Zm13 0h3v7h-3v-7Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconStudents() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm-7.5 8a7.5 7.5 0 0 1 15 0"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 12.5 9.5 17 19 7.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconDefaulters() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 8v5m0 3h.01M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconAdmin() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 3 4 7v5c0 5 3.5 8.5 8 9 4.5-.5 8-4 8-9V7l-8-4Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function navClassName({ isActive }: { isActive: boolean }): string {
  return [
    "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors duration-150",
    isActive
      ? "bg-[var(--shell-nav-active-bg)] text-[var(--shell-nav-active-ink)]"
      : "text-[var(--shell-nav-ink)] hover:bg-white",
  ].join(" ");
}

function ShellNav({
  onNavigate,
  showAdmin,
  studentsHref,
  markHref,
  defaultersHref,
}: {
  onNavigate?: () => void;
  showAdmin: boolean;
  studentsHref: string;
  markHref: string;
  defaultersHref: string;
}) {
  return (
    <nav className="flex flex-col gap-1 px-3" aria-label="Main">
      <NavLink to="/" end className={navClassName} onClick={onNavigate}>
        <IconHome />
        Dashboard
      </NavLink>
      <NavLink to="/classes" className={navClassName} onClick={onNavigate}>
        <IconClasses />
        My Classes
      </NavLink>
      <NavLink to={studentsHref} className={navClassName} onClick={onNavigate}>
        <IconStudents />
        Students
      </NavLink>
      <NavLink to={markHref} className={navClassName} onClick={onNavigate}>
        <IconMark />
        Marking
      </NavLink>
      <NavLink
        to={defaultersHref}
        className={navClassName}
        onClick={onNavigate}
      >
        <IconDefaulters />
        Defaulters
      </NavLink>
      {showAdmin && (
        <NavLink
          to="/admin/schools"
          className={navClassName}
          onClick={onNavigate}
        >
          <IconAdmin />
          School Admin
        </NavLink>
      )}
    </nav>
  );
}

function BrandMark() {
  return (
    <Link to="/" className="flex items-center gap-3 px-4 py-5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-sm font-bold text-white">
        CT
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-[var(--ink)]">
          Classroom Tracker
        </span>
        <span className="block truncate text-xs text-[var(--muted)]">
          Teacher workspace
        </span>
      </span>
    </Link>
  );
}

function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path
        d="M4 6h12M4 10h12M4 14h12"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function userInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export function AppShell({ children }: { children?: ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const showAdmin = Boolean(user && canManageSchool(user.role));
  const showBack = location.pathname !== "/";

  const homeQuery = useQuery({
    queryKey: ["home"],
    queryFn: async () =>
      homeResponseSchema.parse(await apiFetch<unknown>("/home")),
  });

  const classes = homeQuery.data?.classes ?? [];
  const firstClass = classes[0];
  const studentsHref = firstClass
    ? `/classes/${firstClass.id}/students`
    : "/classes";
  const markHref = firstClass ? `/classes/${firstClass.id}/grid` : "/classes";
  const defaultersHref = firstClass
    ? `/classes/${firstClass.id}/defaulters`
    : "/classes";

  const searchHits = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return classes
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 5);
  }, [classes, search]);

  function onSearchSubmit(event: FormEvent) {
    event.preventDefault();
    const hit = searchHits[0] ?? classes.find((c) =>
      c.name.toLowerCase().includes(search.trim().toLowerCase()),
    );
    if (hit) {
      void navigate(`/classes/${hit.id}/grid`);
      setSearch("");
      return;
    }
    void navigate("/classes");
  }

  return (
    <div className="app-shell min-h-screen lg:grid lg:grid-cols-[15.5rem_1fr]">
      <aside className="hidden border-r border-[var(--shell-border)] bg-[var(--shell-nav-bg)] lg:flex lg:flex-col">
        <BrandMark />
        <ShellNav
          showAdmin={showAdmin}
          studentsHref={studentsHref}
          markHref={markHref}
          defaultersHref={defaultersHref}
        />
        <div className="mt-auto border-t border-[var(--shell-border)] p-4 text-xs text-[var(--muted)]">
          Classroom Tracker
        </div>
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/35"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-[var(--shell-nav-bg)] shadow-xl animate-[shell-slide-in_180ms_ease-out]">
            <BrandMark />
            <ShellNav
              showAdmin={showAdmin}
              studentsHref={studentsHref}
              markHref={markHref}
              defaultersHref={defaultersHref}
              onNavigate={() => setMenuOpen(false)}
            />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-[var(--shell-border)] bg-[var(--surface)]/95 backdrop-blur-sm">
          <div className="flex min-h-14 items-center gap-3 px-3 py-2 sm:px-5">
            <button
              type="button"
              className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--shell-border)] text-[var(--ink)] lg:hidden"
              aria-expanded={menuOpen}
              aria-label="Open menu"
              onClick={() => setMenuOpen(true)}
            >
              <MenuIcon />
            </button>
            {showBack && (
              <BackButton className="hidden min-h-11 items-center rounded-xl border border-[var(--shell-border)] bg-[var(--surface)] px-3 text-sm font-medium text-[var(--ink)] sm:flex" />
            )}

            <form
              onSubmit={onSearchSubmit}
              className="relative mx-auto hidden min-w-0 flex-1 md:block md:max-w-xl"
            >
              <label className="sr-only" htmlFor="shell-search">
                Search classes
              </label>
              <input
                id="shell-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search classes (Enter)"
                className="min-h-11 w-full rounded-xl border border-[var(--shell-border)] bg-[var(--shell-table-head)] px-4 text-sm text-[var(--ink)] outline-none ring-[var(--accent)] placeholder:text-[var(--muted)] focus:bg-white focus:ring-2"
              />
              {searchHits.length > 0 && (
                <ul className="absolute left-0 right-0 top-[calc(100%+0.35rem)] z-20 overflow-hidden rounded-xl border border-[var(--shell-border)] bg-white shadow-[var(--card-shadow)]">
                  {searchHits.map((hit) => (
                    <li key={hit.id}>
                      <button
                        type="button"
                        className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-[var(--shell-table-head)]"
                        onClick={() => {
                          void navigate(`/classes/${hit.id}/grid`);
                          setSearch("");
                        }}
                      >
                        <span className="font-medium text-[var(--ink)]">
                          {hit.name}
                        </span>
                        <span className="text-xs text-[var(--muted)]">
                          Open marking
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </form>

            <div className="ml-auto flex shrink-0 items-center gap-2">
              <div className="hidden text-right sm:block">
                <p className="truncate text-sm font-semibold text-[var(--ink)]">
                  {user?.name ?? "Signed in"}
                </p>
                <p className="truncate text-xs text-[var(--muted)]">
                  {user ? roleLabel(user.role) : ""}
                </p>
              </div>
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent)]"
                aria-hidden
              >
                {user ? userInitials(user.name) : "?"}
              </span>
              <button
                type="button"
                onClick={() => void logout()}
                className="min-h-11 rounded-xl border border-[var(--shell-border)] px-3 text-sm text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                Log out
              </button>
            </div>
          </div>
        </header>

        <div className="flex-1 px-3 py-5 sm:px-5 lg:px-8">
          {children ?? <Outlet />}
        </div>
      </div>
    </div>
  );
}
