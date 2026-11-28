import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  School,
  Search,
  Settings,
  Shield,
} from "lucide-react";
import type { Role } from "@classroom-tracker/shared";
import { useAuth } from "../auth";
import { useHome } from "../hooks/useHome";
import { Breadcrumbs, type BreadcrumbItem } from "./Breadcrumbs";

function roleLabel(role: Role): string {
  switch (role) {
    case "ADMIN":
      return "Administrator";
    case "CLASS_TEACHER":
      return "Class teacher";
    case "TEACHER":
      return "Teacher";
    default:
      return role;
  }
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

const NAV = [
  { to: "/", label: "Home", icon: LayoutDashboard, end: true },
  { to: "/classes", label: "Classes", icon: School, end: false },
  { to: "/admin/schools", label: "School setup", icon: Shield, end: false },
  { to: "/settings", label: "Settings", icon: Settings, end: false },
] as const;

function crumbsFor(pathname: string): BreadcrumbItem[] {
  if (pathname === "/") return [{ label: "Home" }];
  if (pathname.startsWith("/admin/schools")) {
    return [{ label: "Home", to: "/" }, { label: "School setup" }];
  }
  if (pathname === "/classes") {
    return [{ label: "Home", to: "/" }, { label: "Classes" }];
  }
  if (pathname === "/settings") {
    return [{ label: "Home", to: "/" }, { label: "Settings" }];
  }
  if (pathname.includes("/defaulters")) {
    return [
      { label: "Home", to: "/" },
      { label: "Classes", to: "/classes" },
      { label: "Defaulters" },
    ];
  }
  if (pathname.includes("/report")) {
    return [
      { label: "Home", to: "/" },
      { label: "Classes", to: "/classes" },
      { label: "Student report" },
    ];
  }
  if (pathname.includes("/students")) {
    return [
      { label: "Home", to: "/" },
      { label: "Classes", to: "/classes" },
      { label: "Students" },
    ];
  }
  return [{ label: "Home", to: "/" }, { label: "Classroom Tracker" }];
}

function navClass(collapsed: boolean, isActive: boolean): string {
  return [
    "flex min-h-11 items-center gap-3 rounded-xl text-sm font-medium transition-colors",
    collapsed ? "justify-center px-0" : "px-3",
    isActive
      ? "bg-[var(--shell-nav-active-bg)] text-[var(--shell-nav-active-ink)]"
      : "text-[var(--shell-nav-ink)] hover:bg-slate-50",
  ].join(" ");
}

export function AdminLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const homeQuery = useHome();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const classes = homeQuery.data?.classes ?? [];
  const hits = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return classes.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 6);
  }, [classes, search]);

  useEffect(() => {
    function onDoc(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  function openClass(id: string) {
    setSearch("");
    setDrawer(false);
    void navigate(`/classes/${id}/students`);
  }

  function onSearch(event: FormEvent) {
    event.preventDefault();
    if (hits[0]) openClass(hits[0].id);
  }

  const sidebar = (mobile: boolean) => (
    <div className="flex h-full flex-col">
      <div
        className={`flex items-center gap-3 px-4 py-5 ${collapsed && !mobile ? "justify-center px-2" : ""}`}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--navy)] text-xs font-bold text-white">
          CT
        </span>
        {(!collapsed || mobile) && (
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-[var(--ink)]">
              Classroom Tracker
            </span>
            <span className="block truncate text-xs text-[var(--muted)]">
              School admin
            </span>
          </span>
        )}
      </div>
      <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Admin">
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={collapsed && !mobile ? item.label : undefined}
              onClick={() => setDrawer(false)}
              className={({ isActive }) => navClass(collapsed && !mobile, isActive)}
            >
              <Icon size={18} strokeWidth={1.75} />
              {(!collapsed || mobile) && <span>{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div
      className="app-shell min-h-screen lg:grid"
      style={{ gridTemplateColumns: collapsed ? "76px 1fr" : "248px 1fr" }}
    >
      <aside className="no-print hidden border-r border-[var(--shell-border)] bg-white lg:block">
        {sidebar(false)}
      </aside>
      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/40"
            aria-label="Close menu"
            onClick={() => setDrawer(false)}
          />
          <aside className="relative z-10 h-full w-[248px] max-w-[85vw] bg-white shadow-xl">
            {sidebar(true)}
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-[68px] items-center gap-3 border-b border-[var(--shell-border)] bg-white/95 px-3 backdrop-blur sm:px-5">
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--shell-border)] lg:hidden"
            aria-label="Open menu"
            onClick={() => setDrawer(true)}
          >
            <Menu size={18} />
          </button>
          <button
            type="button"
            className="hidden h-11 w-11 items-center justify-center rounded-xl border border-[var(--shell-border)] text-[var(--muted)] lg:flex"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed((value) => !value)}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
          <div className="hidden min-w-0 md:block">
            <Breadcrumbs items={crumbsFor(location.pathname)} className="mb-0" />
          </div>
          <form
            onSubmit={onSearch}
            className="relative ml-auto hidden min-w-0 flex-1 md:block md:max-w-md"
          >
            <label htmlFor="admin-search" className="sr-only">
              Search classes
            </label>
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
            <input
              id="admin-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search classes"
              className="h-11 w-full rounded-xl border border-[var(--shell-border)] bg-[var(--bg)] pl-9 pr-3 text-sm outline-none focus:border-[var(--accent)] focus:bg-white"
            />
            {hits.length > 0 && (
              <ul className="absolute left-0 right-0 top-[calc(100%+6px)] z-20 overflow-hidden rounded-xl border border-[var(--shell-border)] bg-white shadow-[var(--card-shadow)]">
                {hits.map((hit) => (
                  <li key={hit.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-slate-50"
                      onClick={() => openClass(hit.id)}
                    >
                      <span className="font-medium">{hit.name}</span>
                      <span className="text-xs text-[var(--muted)]">Open roster</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </form>
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              className="flex h-11 items-center gap-2 rounded-xl border border-[var(--shell-border)] px-2"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--navy)] text-xs font-bold text-white">
                {user ? initials(user.name) : "?"}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block max-w-32 truncate text-sm font-semibold">
                  {user?.name ?? "Signed in"}
                </span>
                <span className="block text-[11px] text-[var(--muted)]">
                  {user ? roleLabel(user.role) : ""}
                </span>
              </span>
            </button>
            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+6px)] z-20 w-52 rounded-xl border border-[var(--shell-border)] bg-white p-1 shadow-[var(--card-shadow)]"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50"
                  onClick={() => {
                    setMenuOpen(false);
                    void navigate("/settings");
                  }}
                >
                  <Settings size={16} />
                  Settings
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                  onClick={() => void logout()}
                >
                  <LogOut size={16} />
                  Log out
                </button>
              </div>
            )}
          </div>
        </header>
        <div className="flex-1 px-3 py-5 sm:px-5 lg:px-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
