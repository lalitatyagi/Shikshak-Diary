import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { ApiError } from "../api";

export function LoginPage() {
  const { login, isAuthenticated, ready } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("teacher@demo.local");
  const [password, setPassword] = useState("Teacher123!");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (ready && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      await login(email.trim(), password);
      void navigate("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center overflow-hidden bg-[#f4f7fb] px-4 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-[#ccfbf1]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 -left-16 h-96 w-96 rounded-full bg-[#ccfbf1]/70"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-48 -right-24 h-[32rem] w-[32rem] rounded-full bg-[#dbeafe]"
      />

      <div className="relative mx-auto grid w-full max-w-5xl items-center gap-10 md:grid-cols-[1.1fr_0.9fr]">
        <section className="px-1 pt-2 lg:pr-6">
          <p className="text-sm font-semibold tracking-wide text-[var(--accent)]">
            Classroom Tracker
          </p>
          <h1 className="mt-2 max-w-md text-[32px] font-semibold leading-tight tracking-tight text-[var(--navy)]">
            Mark the class before the bell.
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-6 text-[var(--muted)]">
            Homework, notebooks, and attendance for a real classroom. One tap
            per student.
          </p>
          <ClassroomSketch />
        </section>

        <form
          onSubmit={onSubmit}
          className="relative rounded-[24px] border border-[#d7e3f4] bg-white px-5 pb-5 pt-5 shadow-[0_16px_40px_rgb(23_37_84_/_8%)]"
        >
          <label className="block text-sm">
            <span className="text-[var(--muted)]">Email</span>
            <input
              className="mt-1 w-full rounded-xl border border-[#d7e3f4] px-3 py-3 text-base outline-none focus:border-[var(--accent)]"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="mt-4 block text-sm">
            <span className="text-[var(--muted)]">Password</span>
            <input
              className="mt-1 w-full rounded-xl border border-[#d7e3f4] px-3 py-3 text-base outline-none focus:border-[var(--accent)]"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="mt-5 min-h-12 w-full rounded-xl bg-[var(--accent)] px-4 text-base font-medium text-white disabled:opacity-60"
          >
            {pending ? "Signing in…" : "Sign in"}
          </button>
          <p className="mt-3 text-center text-sm">
            <Link to="/forgot-password" className="text-[var(--accent)] underline">
              Forgot password?
            </Link>
          </p>
          <p className="mt-4 text-center text-sm text-[var(--muted)]">
            No account?{" "}
            <Link to="/register" className="text-[var(--accent)] underline">
              Sign up
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}

function ClassroomSketch() {
  return (
    <svg
      viewBox="0 0 440 210"
      className="mt-4 mb-2 h-44 w-full max-w-lg md:h-64"
      role="img"
      aria-label="A teacher marking a class register beside a blackboard"
    >
      <ellipse cx="210" cy="196" rx="150" ry="10" fill="#e2e8f0" />
      <circle cx="400" cy="34" r="14" fill="#fde68a" />
      <path
        d="M400 12v6M400 50v6M378 34h6M416 34h6"
        stroke="#f59e0b"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect x="24" y="22" width="156" height="100" rx="16" fill="#172554" />
      <text
        x="40"
        y="62"
        fill="#99f6e4"
        fontSize="20"
        fontFamily="sans-serif"
        fontWeight="700"
      >
        Well done
      </text>
      <text x="42" y="98" fill="#ecfdf5" fontSize="18" fontFamily="sans-serif">
        ✓ ✓ ✓  ✗
      </text>
      <rect x="200" y="96" width="72" height="56" rx="8" fill="#ffffff" stroke="#cbd5e1" />
      <rect x="212" y="110" width="44" height="6" rx="3" fill="#0f766e" />
      <rect x="212" y="124" width="30" height="6" rx="3" fill="#fca5a5" />
      <rect x="212" y="138" width="38" height="6" rx="3" fill="#e2e8f0" />
      <circle cx="330" cy="58" r="22" fill="#fdba74" />
      <path d="M312 54c4-16 32-16 36 2" fill="#172554" />
      <circle cx="322" cy="58" r="2.2" fill="#172554" />
      <circle cx="338" cy="58" r="2.2" fill="#172554" />
      <path
        d="M322 68c5 5 12 5 17 0"
        fill="none"
        stroke="#172554"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="308" y="84" width="44" height="50" rx="14" fill="#0f766e" />
      <rect x="316" y="132" width="12" height="40" rx="6" fill="#1e293b" />
      <rect x="332" y="132" width="12" height="40" rx="6" fill="#1e293b" />
      <path
        d="M308 100c-24 6-30 22-16 30"
        fill="none"
        stroke="#fdba74"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <circle cx="102" cy="158" r="12" fill="#fdba74" />
      <path d="M91 154c3-10 19-10 22 0" fill="#b45309" />
      <rect x="90" y="170" width="24" height="18" rx="8" fill="#f59e0b" />
      <rect x="74" y="176" width="56" height="8" rx="3" fill="#94a3b8" />
    </svg>
  );
}
