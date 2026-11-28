import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  canManageSchool,
  classSchema,
  schoolMemberSchema,
  schoolSchema,
  type ClassDto,
  type SchoolDto,
  type SchoolMemberDto,
} from "@classroom-tracker/shared";
import { z } from "zod";
import { ApiError, apiFetch } from "../api";
import { useAuth } from "../auth";
import { Breadcrumbs } from "../components/Breadcrumbs";

const schoolsSchema = z.array(schoolSchema);
const membersSchema = z.array(schoolMemberSchema);
const classesSchema = z.array(classSchema);

type WizardStep = "school" | "classes" | "teachers" | "assign";

const STEPS: Array<{ id: WizardStep; label: string; hint: string }> = [
  { id: "school", label: "1. School", hint: "Select or create the school" },
  { id: "classes", label: "2. Classes", hint: "Create class sections" },
  { id: "teachers", label: "3. Teachers", hint: "Add or invite teachers" },
  {
    id: "assign",
    label: "4. Assign",
    hint: "Link teachers to classes (required for them to see work)",
  },
];

export function AdminSchoolsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<WizardStep>("school");
  const [schoolId, setSchoolId] = useState("");
  const [schoolName, setSchoolName] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const [teacherName, setTeacherName] = useState("");
  const [teacherEmail, setTeacherEmail] = useState("");
  const [teacherPassword, setTeacherPassword] = useState("");
  const [teacherPhone, setTeacherPhone] = useState("");
  const [teacherRole, setTeacherRole] = useState<"TEACHER" | "CLASS_TEACHER">(
    "TEACHER",
  );

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"TEACHER" | "CLASS_TEACHER">(
    "TEACHER",
  );

  const [assignTeacherId, setAssignTeacherId] = useState("");
  const [assignClassId, setAssignClassId] = useState("");
  const [assignSubject, setAssignSubject] = useState("General");

  const [className, setClassName] = useState("");
  const [academicYear, setAcademicYear] = useState("2025-26");
  const [classSubject, setClassSubject] = useState("General");

  const isAdmin = Boolean(user && canManageSchool(user.role));

  const schoolsQuery = useQuery({
    queryKey: ["schools"],
    enabled: isAdmin,
    queryFn: async () =>
      schoolsSchema.parse(await apiFetch<unknown>("/schools")),
  });
  const schools = schoolsQuery.data ?? [];

  useEffect(() => {
    if (schools.length === 1 && !schoolId) {
      setSchoolId(schools[0]!.id);
    }
  }, [schools, schoolId]);

  const membersQuery = useQuery({
    queryKey: ["school-members", schoolId],
    enabled: isAdmin && Boolean(schoolId),
    queryFn: async () =>
      membersSchema.parse(
        await apiFetch<unknown>(`/schools/${schoolId}/members`),
      ),
  });

  const classesQuery = useQuery({
    queryKey: ["school-classes", schoolId],
    enabled: isAdmin && Boolean(schoolId),
    queryFn: async () =>
      classesSchema.parse(
        await apiFetch<unknown>(`/schools/${schoolId}/classes`),
      ),
  });

  const members = membersQuery.data ?? [];
  const schoolClasses = classesQuery.data ?? [];

  const selectedSchool = useMemo(
    () => schools.find((s) => s.id === schoolId) ?? null,
    [schools, schoolId],
  );

  const unassignedCount = members.filter((m) => m.classNames.length === 0)
    .length;

  function goStep(next: WizardStep) {
    setStep(next);
    setFormError(null);
  }

  const createSchool = useMutation({
    mutationFn: async () =>
      schoolSchema.parse(
        await apiFetch<unknown>("/schools", {
          method: "POST",
          body: JSON.stringify({ name: schoolName.trim() }),
        }),
      ),
    onSuccess: async (school) => {
      setSchoolName("");
      setFormError(null);
      setNote(`Created school ${school.name}. Next: create a class.`);
      setSchoolId(school.id);
      await queryClient.invalidateQueries({ queryKey: ["schools"] });
      goStep("classes");
    },
    onError: (err) => {
      setNote(null);
      setFormError(
        err instanceof ApiError ? err.message : "Could not create school",
      );
    },
  });

  const addTeacher = useMutation({
    mutationFn: async () =>
      schoolMemberSchema.parse(
        await apiFetch<unknown>(`/schools/${schoolId}/teachers`, {
          method: "POST",
          body: JSON.stringify({
            name: teacherName.trim(),
            email: teacherEmail.trim(),
            password: teacherPassword,
            role: teacherRole,
            phone: teacherPhone.trim() || undefined,
          }),
        }),
      ),
    onSuccess: async (member) => {
      setTeacherName("");
      setTeacherEmail("");
      setTeacherPassword("");
      setTeacherPhone("");
      setFormError(null);
      setAssignTeacherId(member.userId);
      setNote(
        `Created ${member.name}. Next: assign them to a class so they can see it.`,
      );
      await queryClient.invalidateQueries({
        queryKey: ["school-members", schoolId],
      });
      goStep("assign");
    },
    onError: (err) => {
      setNote(null);
      setFormError(
        err instanceof ApiError ? err.message : "Could not add teacher",
      );
    },
  });

  const inviteMember = useMutation({
    mutationFn: async () =>
      schoolMemberSchema.parse(
        await apiFetch<unknown>(`/schools/${schoolId}/members`, {
          method: "POST",
          body: JSON.stringify({
            email: inviteEmail.trim(),
            role: inviteRole,
          }),
        }),
      ),
    onSuccess: async (member) => {
      setInviteEmail("");
      setFormError(null);
      setAssignTeacherId(member.userId);
      setNote(
        `Invited ${member.email}. Next: assign them to a class so they can see it.`,
      );
      await queryClient.invalidateQueries({
        queryKey: ["school-members", schoolId],
      });
      goStep("assign");
    },
    onError: (err) => {
      setNote(null);
      setFormError(
        err instanceof ApiError ? err.message : "Could not invite teacher",
      );
    },
  });

  const createClass = useMutation({
    mutationFn: async () =>
      classSchema.parse(
        await apiFetch<unknown>("/classes", {
          method: "POST",
          body: JSON.stringify({
            schoolId,
            name: className.trim(),
            academicYear: academicYear.trim(),
            subjectName: classSubject.trim() || "General",
          }),
        }),
      ),
    onSuccess: async (classroom) => {
      setClassName("");
      setFormError(null);
      setAssignClassId(classroom.id);
      setNote(
        `Created class ${classroom.name}. Next: add teachers, then assign them.`,
      );
      await queryClient.invalidateQueries({
        queryKey: ["school-classes", schoolId],
      });
      await queryClient.invalidateQueries({ queryKey: ["home"] });
      await queryClient.invalidateQueries({ queryKey: ["classes"] });
      goStep("teachers");
    },
    onError: (err) => {
      setNote(null);
      setFormError(
        err instanceof ApiError ? err.message : "Could not create class",
      );
    },
  });

  const assignTeacher = useMutation({
    mutationFn: async () =>
      apiFetch<{ classId: string; teacherId: string; subjectName: string }>(
        `/classes/${assignClassId}/assignments`,
        {
          method: "POST",
          body: JSON.stringify({
            teacherId: assignTeacherId,
            subjectName: assignSubject.trim() || "General",
          }),
        },
      ),
    onSuccess: async () => {
      setFormError(null);
      setNote(
        "Teacher assigned. They will see this class on Dashboard / My Classes after refresh.",
      );
      await queryClient.invalidateQueries({
        queryKey: ["school-members", schoolId],
      });
      await queryClient.invalidateQueries({ queryKey: ["home"] });
    },
    onError: (err) => {
      setNote(null);
      setFormError(
        err instanceof ApiError ? err.message : "Could not assign teacher",
      );
    },
  });

  if (user && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  const fieldClass =
    "mt-1 w-full rounded-md border border-[var(--shell-border)] px-3 py-2.5 text-base";
  const panelClass =
    "rounded-md border border-[var(--shell-border)] bg-[var(--surface)] p-4";

  return (
    <div className="mx-auto max-w-4xl">
      <Breadcrumbs
        items={[{ label: "Dashboard", to: "/" }, { label: "School Admin" }]}
      />
      <header className="mb-4 border-b border-[var(--shell-border)] pb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
          Module
        </p>
        <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-[var(--navy)]">
          School Admin
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Setup wizard: school → classes → teachers → assign. Teachers only see
          classes after step 4.
        </p>
      </header>

      <ol className="mb-5 grid gap-2 sm:grid-cols-4">
        {STEPS.map((item) => {
          const active = step === item.id;
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => goStep(item.id)}
                className={`flex min-h-14 w-full flex-col items-start rounded-md border px-3 py-2 text-left ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                    : "border-[var(--shell-border)] bg-[var(--surface)] text-[var(--ink)]"
                }`}
              >
                <span className="text-sm font-semibold">{item.label}</span>
                <span
                  className={`mt-0.5 text-xs ${active ? "text-white/80" : "text-[var(--muted)]"}`}
                >
                  {item.hint}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {selectedSchool && (
        <p className="mb-4 text-sm text-[var(--muted)]">
          Working school:{" "}
          <span className="font-medium text-[var(--ink)]">
            {selectedSchool.name}
          </span>
          {" · "}
          {schoolClasses.length} class
          {schoolClasses.length === 1 ? "" : "es"}
          {" · "}
          {members.length} teacher
          {members.length === 1 ? "" : "s"}
          {unassignedCount > 0
            ? ` · ${unassignedCount} not assigned to any class`
            : ""}
        </p>
      )}

      {formError && (
        <p className="mb-3 text-sm text-red-700" role="alert">
          {formError}
        </p>
      )}
      {note && (
        <p className="mb-3 rounded-md border border-[var(--accent)]/30 bg-[var(--shell-table-head)] px-3 py-2 text-sm text-[var(--ink)]">
          {note}
        </p>
      )}

      {step === "school" && (
        <div className="space-y-4">
          <section className={panelClass}>
            <h2 className="text-base font-semibold text-[var(--ink)]">
              Select school
            </h2>
            {schools.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--muted)]">
                No school yet. Create one below.
              </p>
            ) : (
              <label className="mt-3 block text-sm">
                <span className="text-[var(--muted)]">School</span>
                <select
                  className={fieldClass}
                  value={schoolId}
                  onChange={(e) => setSchoolId(e.target.value)}
                >
                  <option value="">Select school</option>
                  {schools.map((school: SchoolDto) => (
                    <option key={school.id} value={school.id}>
                      {school.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {schoolId && (
              <button
                type="button"
                onClick={() => {
                  setNote("Continue with selected school.");
                  goStep("classes");
                }}
                className="mt-3 min-h-11 rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-white"
              >
                Continue to classes →
              </button>
            )}
          </section>

          <section className={panelClass}>
            <h2 className="text-base font-semibold text-[var(--ink)]">
              Create school
            </h2>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                setFormError(null);
                createSchool.mutate();
              }}
              className="mt-3 space-y-3"
            >
              <label className="block text-sm">
                <span className="text-[var(--muted)]">School name</span>
                <input
                  className={fieldClass}
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="e.g. Green Valley Public School"
                  required
                  maxLength={120}
                />
              </label>
              <button
                type="submit"
                disabled={createSchool.isPending}
                className="min-h-11 rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-white disabled:opacity-60"
              >
                {createSchool.isPending ? "Creating…" : "Create school"}
              </button>
            </form>
          </section>
        </div>
      )}

      {step === "classes" && (
        <div className="space-y-4">
          {!schoolId ? (
            <p className="text-sm text-[var(--muted)]">
              Select or create a school in step 1 first.
            </p>
          ) : (
            <>
              <section className={panelClass}>
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  New class
                </h2>
                <form
                  onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    setFormError(null);
                    setNote(null);
                    createClass.mutate();
                  }}
                  className="mt-3 grid gap-3 sm:grid-cols-3"
                >
                  <label className="block text-sm sm:col-span-1">
                    <span className="text-[var(--muted)]">Class name</span>
                    <input
                      className={fieldClass}
                      value={className}
                      onChange={(e) => setClassName(e.target.value)}
                      placeholder="e.g. 9-A"
                      required
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="text-[var(--muted)]">Academic year</span>
                    <input
                      className={fieldClass}
                      value={academicYear}
                      onChange={(e) => setAcademicYear(e.target.value)}
                      required
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="text-[var(--muted)]">Admin subject</span>
                    <input
                      className={fieldClass}
                      value={classSubject}
                      onChange={(e) => setClassSubject(e.target.value)}
                    />
                  </label>
                  <div className="sm:col-span-3">
                    <button
                      type="submit"
                      disabled={createClass.isPending}
                      className="min-h-11 rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-white disabled:opacity-60"
                    >
                      {createClass.isPending ? "Creating…" : "Create class"}
                    </button>
                  </div>
                </form>
              </section>

              <section className={panelClass}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-[var(--ink)]">
                    Class register ({schoolClasses.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => goStep("teachers")}
                    className="text-sm font-medium text-[var(--accent)] underline"
                  >
                    Next: Teachers →
                  </button>
                </div>
                {classesQuery.isPending && (
                  <p className="mt-3 text-sm text-[var(--muted)]">Loading…</p>
                )}
                {schoolClasses.length === 0 && !classesQuery.isPending && (
                  <p className="mt-3 text-sm text-[var(--muted)]">
                    No classes yet. Create one above.
                  </p>
                )}
                {schoolClasses.length > 0 && (
                  <div className="mt-3 overflow-x-auto">
                    <table className="min-w-full text-left text-sm">
                      <thead className="border-b border-[var(--shell-border)] bg-[var(--shell-table-head)] text-xs uppercase tracking-wide text-[var(--muted)]">
                        <tr>
                          <th className="px-3 py-2 font-medium">Class</th>
                          <th className="px-3 py-2 font-medium">Year</th>
                          <th className="px-3 py-2 font-medium">Strength</th>
                          <th className="px-3 py-2 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {schoolClasses.map((classroom: ClassDto) => (
                          <tr
                            key={classroom.id}
                            className="border-b border-[var(--shell-border)] last:border-0"
                          >
                            <td className="px-3 py-2.5 font-medium">
                              {classroom.name}
                            </td>
                            <td className="px-3 py-2.5 text-[var(--muted)]">
                              {classroom.academicYear}
                            </td>
                            <td className="px-3 py-2.5 tabular-nums">
                              {classroom.studentCount ?? 0}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex flex-wrap gap-x-3 gap-y-1">
                                <Link
                                  to={`/classes/${classroom.id}/grid`}
                                  className="text-[var(--accent)] underline"
                                >
                                  Grid
                                </Link>
                                <Link
                                  to={`/classes/${classroom.id}/students`}
                                  className="text-[var(--accent)] underline"
                                >
                                  Students
                                </Link>
                                <Link
                                  to={`/classes/${classroom.id}/defaulters`}
                                  className="text-[var(--accent)] underline"
                                >
                                  Defaulters
                                </Link>
                                <button
                                  type="button"
                                  className="text-[var(--accent)] underline"
                                  onClick={() => {
                                    setAssignClassId(classroom.id);
                                    goStep("assign");
                                  }}
                                >
                                  Assign teacher
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {step === "teachers" && (
        <div className="space-y-4">
          {!schoolId ? (
            <p className="text-sm text-[var(--muted)]">
              Select or create a school in step 1 first.
            </p>
          ) : (
            <>
              <section className={panelClass}>
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  Add teacher (new login)
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Creates a login and adds them to this school (no SMS OTP).
                </p>
                <form
                  onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    setFormError(null);
                    setNote(null);
                    addTeacher.mutate();
                  }}
                  className="mt-3 grid gap-3 sm:grid-cols-2"
                >
                  <label className="block text-sm">
                    <span className="text-[var(--muted)]">Name</span>
                    <input
                      className={fieldClass}
                      value={teacherName}
                      onChange={(e) => setTeacherName(e.target.value)}
                      required
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="text-[var(--muted)]">Email</span>
                    <input
                      type="email"
                      className={fieldClass}
                      value={teacherEmail}
                      onChange={(e) => setTeacherEmail(e.target.value)}
                      required
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="text-[var(--muted)]">Password</span>
                    <input
                      type="password"
                      minLength={8}
                      className={fieldClass}
                      value={teacherPassword}
                      onChange={(e) => setTeacherPassword(e.target.value)}
                      required
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="text-[var(--muted)]">
                      Mobile (optional)
                    </span>
                    <input
                      type="tel"
                      className={fieldClass}
                      value={teacherPhone}
                      onChange={(e) => setTeacherPhone(e.target.value)}
                      placeholder="10-digit Indian mobile"
                    />
                  </label>
                  <label className="block text-sm sm:col-span-2">
                    <span className="text-[var(--muted)]">Role</span>
                    <select
                      className={fieldClass}
                      value={teacherRole}
                      onChange={(e) =>
                        setTeacherRole(
                          e.target.value as "TEACHER" | "CLASS_TEACHER",
                        )
                      }
                    >
                      <option value="TEACHER">Subject teacher</option>
                      <option value="CLASS_TEACHER">
                        Class teacher (roster)
                      </option>
                    </select>
                  </label>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={addTeacher.isPending}
                      className="min-h-11 rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-white disabled:opacity-60"
                    >
                      {addTeacher.isPending ? "Adding…" : "Add teacher"}
                    </button>
                  </div>
                </form>
              </section>

              <section className={panelClass}>
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  Invite existing account
                </h2>
                <form
                  onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    setFormError(null);
                    setNote(null);
                    inviteMember.mutate();
                  }}
                  className="mt-3 grid gap-3 sm:grid-cols-2"
                >
                  <label className="block text-sm">
                    <span className="text-[var(--muted)]">Email</span>
                    <input
                      type="email"
                      className={fieldClass}
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      required
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="text-[var(--muted)]">Role</span>
                    <select
                      className={fieldClass}
                      value={inviteRole}
                      onChange={(e) =>
                        setInviteRole(
                          e.target.value as "TEACHER" | "CLASS_TEACHER",
                        )
                      }
                    >
                      <option value="TEACHER">Subject teacher</option>
                      <option value="CLASS_TEACHER">Class teacher</option>
                    </select>
                  </label>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={inviteMember.isPending}
                      className="min-h-11 rounded-md border border-[var(--accent)] px-4 text-sm font-medium text-[var(--accent)] disabled:opacity-60"
                    >
                      {inviteMember.isPending ? "Inviting…" : "Invite"}
                    </button>
                  </div>
                </form>
              </section>

              <section className={panelClass}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-[var(--ink)]">
                    Teacher register ({members.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => goStep("assign")}
                    className="text-sm font-medium text-[var(--accent)] underline"
                  >
                    Next: Assign →
                  </button>
                </div>
                {membersQuery.isPending && (
                  <p className="mt-3 text-sm text-[var(--muted)]">Loading…</p>
                )}
                {members.length === 0 && !membersQuery.isPending && (
                  <p className="mt-3 text-sm text-[var(--muted)]">
                    No teachers yet.
                  </p>
                )}
                {members.length > 0 && (
                  <div className="mt-3 overflow-x-auto">
                    <table className="min-w-full text-left text-sm">
                      <thead className="border-b border-[var(--shell-border)] bg-[var(--shell-table-head)] text-xs uppercase tracking-wide text-[var(--muted)]">
                        <tr>
                          <th className="px-3 py-2 font-medium">Name</th>
                          <th className="px-3 py-2 font-medium">Email</th>
                          <th className="px-3 py-2 font-medium">Role</th>
                          <th className="px-3 py-2 font-medium">Classes</th>
                          <th className="px-3 py-2 font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {members.map((member: SchoolMemberDto) => (
                          <tr
                            key={member.userId}
                            className="border-b border-[var(--shell-border)] last:border-0"
                          >
                            <td className="px-3 py-2.5 font-medium">
                              {member.name}
                            </td>
                            <td className="px-3 py-2.5 text-[var(--muted)]">
                              {member.email}
                            </td>
                            <td className="px-3 py-2.5 text-[var(--muted)]">
                              {member.role === "CLASS_TEACHER"
                                ? "Class teacher"
                                : member.role === "TEACHER"
                                  ? "Subject teacher"
                                  : member.role}
                            </td>
                            <td className="px-3 py-2.5">
                              {member.classNames.length > 0
                                ? member.classNames.join(", ")
                                : "— not assigned"}
                            </td>
                            <td className="px-3 py-2.5">
                              <button
                                type="button"
                                className="text-[var(--accent)] underline"
                                onClick={() => {
                                  setAssignTeacherId(member.userId);
                                  goStep("assign");
                                }}
                              >
                                Assign
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {step === "assign" && (
        <div className="space-y-4">
          {!schoolId ? (
            <p className="text-sm text-[var(--muted)]">
              Select or create a school in step 1 first.
            </p>
          ) : (
            <section className={panelClass}>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Assign teacher to class
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Without this step, the teacher&apos;s Dashboard stays empty for
                that class.
              </p>
              {schoolClasses.length === 0 || members.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--muted)]">
                  Need at least one class and one teacher.{" "}
                  {schoolClasses.length === 0 && (
                    <button
                      type="button"
                      className="text-[var(--accent)] underline"
                      onClick={() => goStep("classes")}
                    >
                      Create a class
                    </button>
                  )}
                  {schoolClasses.length === 0 && members.length === 0
                    ? " and "
                    : null}
                  {members.length === 0 && (
                    <button
                      type="button"
                      className="text-[var(--accent)] underline"
                      onClick={() => goStep("teachers")}
                    >
                      add a teacher
                    </button>
                  )}
                  .
                </p>
              ) : (
                <form
                  onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    setFormError(null);
                    setNote(null);
                    assignTeacher.mutate();
                  }}
                  className="mt-3 grid gap-3 sm:grid-cols-3"
                >
                  <label className="block text-sm sm:col-span-1">
                    <span className="text-[var(--muted)]">Teacher</span>
                    <select
                      className={fieldClass}
                      value={assignTeacherId}
                      onChange={(e) => setAssignTeacherId(e.target.value)}
                      required
                    >
                      <option value="">Select teacher</option>
                      {members.map((m) => (
                        <option key={m.userId} value={m.userId}>
                          {m.name} ({m.email})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm">
                    <span className="text-[var(--muted)]">Class</span>
                    <select
                      className={fieldClass}
                      value={assignClassId}
                      onChange={(e) => setAssignClassId(e.target.value)}
                      required
                    >
                      <option value="">Select class</option>
                      {schoolClasses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.academicYear})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm">
                    <span className="text-[var(--muted)]">Subject</span>
                    <input
                      className={fieldClass}
                      value={assignSubject}
                      onChange={(e) => setAssignSubject(e.target.value)}
                      required
                    />
                  </label>
                  <div className="sm:col-span-3">
                    <button
                      type="submit"
                      disabled={
                        assignTeacher.isPending ||
                        !assignTeacherId ||
                        !assignClassId
                      }
                      className="min-h-11 rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-white disabled:opacity-60"
                    >
                      {assignTeacher.isPending
                        ? "Assigning…"
                        : "Assign teacher"}
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
