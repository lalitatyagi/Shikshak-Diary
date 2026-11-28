import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { School, Shield, Users } from "lucide-react";
import {
  classSchema,
  schoolMemberSchema,
  schoolSchema,
} from "@classroom-tracker/shared";
import { z } from "zod";
import { apiFetch } from "../api";
import { useAuth } from "../auth";
import { useHome } from "../hooks/useHome";
import { firstName, greetingForNow } from "../lib/greeting";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
import { KpiCard } from "../components/ui/KpiCard";
import { Panel } from "../components/ui/Panel";
import { Skeleton } from "../components/ui/Skeleton";

const schoolsSchema = z.array(schoolSchema);
const membersSchema = z.array(schoolMemberSchema);
const classesSchema = z.array(classSchema);

function roleName(role: string): string {
  if (role === "CLASS_TEACHER") return "Class teacher";
  if (role === "TEACHER") return "Subject teacher";
  if (role === "ADMIN") return "Administrator";
  return role;
}

export function AdminHomePage() {
  const { user } = useAuth();
  const homeQuery = useHome();
  const schoolsQuery = useQuery({
    queryKey: ["schools"],
    queryFn: async () => schoolsSchema.parse(await apiFetch<unknown>("/schools")),
  });

  const schools = schoolsQuery.data ?? [];
  const school = schools[0];
  const schoolId = school?.id ?? "";

  const membersQuery = useQuery({
    queryKey: ["school-members", schoolId],
    enabled: Boolean(schoolId),
    queryFn: async () =>
      membersSchema.parse(await apiFetch<unknown>(`/schools/${schoolId}/members`)),
  });
  const classesQuery = useQuery({
    queryKey: ["school-classes", schoolId],
    enabled: Boolean(schoolId),
    queryFn: async () =>
      classesSchema.parse(await apiFetch<unknown>(`/schools/${schoolId}/classes`)),
  });

  const members = membersQuery.data ?? [];
  const schoolClasses = classesQuery.data ?? [];
  const homeClasses = homeQuery.data?.classes ?? [];
  const unassigned = members.filter((member) => member.classNames.length === 0);
  const studentCount = homeClasses.reduce(
    (sum, classroom) => sum + classroom.studentCount,
    0,
  );
  const loading =
    schoolsQuery.isPending ||
    (Boolean(schoolId) && (membersQuery.isPending || classesQuery.isPending));

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[var(--muted)]">School administration</p>
          <h1 className="mt-1 text-[32px] font-semibold tracking-tight text-[var(--navy)]">
            {greetingForNow()}, {firstName(user?.name)}
          </h1>
          <p className="mt-1 max-w-xl text-sm text-[var(--muted)]">
            Set up the school, then assign teachers so they can mark their own classes.
          </p>
        </div>
        <Link
          to="/admin/schools"
          className="inline-flex min-h-11 items-center rounded-xl bg-[var(--navy)] px-4 text-sm font-semibold text-white"
        >
          Open school setup
        </Link>
      </header>

      {schoolsQuery.isError && (
        <div className="mt-6">
          <ErrorState message="Could not load schools." />
        </div>
      )}
      {loading && (
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Skeleton />
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      )}

      {!loading && schools.length === 0 && (
        <div className="mt-6">
          <EmptyState
            title="No school yet"
            body="Create the school, then add classes and teachers."
          />
          <Link
            to="/admin/schools"
            className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-[var(--accent)]"
          >
            Create a school
          </Link>
        </div>
      )}

      {!loading && school && (
        <>
          <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="School summary">
            <KpiCard
              label="Schools"
              value={schools.length}
              hint={school.name}
              icon={<School size={18} />}
              to="/admin/schools"
            />
            <KpiCard
              label="Classes"
              value={schoolClasses.length}
              hint={`${studentCount} students`}
              icon={<School size={18} />}
              to="/classes"
            />
            <KpiCard
              label="Teachers"
              value={members.length}
              hint="In this school"
              icon={<Users size={18} />}
              to="/admin/schools"
            />
            <KpiCard
              label="Unassigned"
              value={unassigned.length}
              hint="Teachers with no class"
              icon={<Shield size={18} />}
              to="/admin/schools"
            />
          </section>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <Panel
              title="Classes"
              action={
                <Link to="/classes" className="text-xs font-medium text-[var(--accent)]">
                  View all
                </Link>
              }
            >
              {schoolClasses.length === 0 ? (
                <EmptyState
                  title="No classes"
                  body="Create a class in school setup, then assign a teacher."
                />
              ) : (
                <ul className="space-y-2">
                  {schoolClasses.map((classroom) => (
                    <li key={classroom.id}>
                      <Link
                        to={`/classes/${classroom.id}/students`}
                        className="flex items-center justify-between rounded-xl border border-[var(--shell-border)] px-3 py-3 hover:border-[var(--accent)]"
                      >
                        <span>
                          <span className="block font-medium">{classroom.name}</span>
                          <span className="text-xs text-[var(--muted)]">
                            {classroom.academicYear}
                          </span>
                        </span>
                        <span className="text-xs font-medium text-[var(--accent)]">
                          Open roster
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel
              title="Teachers"
              action={
                <Link
                  to="/admin/schools"
                  className="text-xs font-medium text-[var(--accent)]"
                >
                  Invite or assign
                </Link>
              }
            >
              {members.length === 0 ? (
                <EmptyState
                  title="No teachers yet"
                  body="Add a teacher account or invite someone who already registered."
                />
              ) : (
                <ul className="space-y-2">
                  {members.map((member) => (
                    <li
                      key={member.userId}
                      className="rounded-xl border border-[var(--shell-border)] px-3 py-3"
                    >
                      <p className="font-medium">{member.name}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {roleName(member.role)} · {member.email}
                      </p>
                      <p className="mt-1 text-xs text-[var(--ink)]">
                        {member.classNames.length === 0
                          ? "Not assigned to a class"
                          : member.classNames.join(", ")}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
