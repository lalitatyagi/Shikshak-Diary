import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { VerifyPhonePage } from "./pages/VerifyPhonePage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { HomePage } from "./pages/HomePage";
import { ClassesPage } from "./pages/ClassesPage";
import { AdminSchoolsPage } from "./pages/AdminSchoolsPage";

import { TickGridPage } from "./pages/TickGridPage";
import { DefaultersPage } from "./pages/DefaultersPage";
import { StudentsPage } from "./pages/StudentsPage";
import { ClassReportPage } from "./pages/ClassReportPage";
import { StudentReportPage } from "./pages/StudentReportPage";
import { ParentReportPage } from "./pages/ParentReportPage";
import { HealthPage } from "./pages/HealthPage";
import { OfflineBanner } from "./components/OfflineBanner";
import { RoleShell } from "./components/RoleShell";
import { canManageSchool } from "@classroom-tracker/shared";
import {
  AttendanceHubPage,
  DefaultersHubPage,
  HomeworkHubPage,
  MarkingHubPage,
  ReportsHubPage,
  StudentsHubPage,
} from "./pages/hubs";
import { PerformancePage } from "./pages/PerformancePage";
import { CalendarPage } from "./pages/CalendarPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { SettingsPage } from "./pages/SettingsPage";
import type { ReactNode } from "react";

function TeachersOnly({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (user && canManageSchool(user.role)) {
    return <Navigate to="/classes" replace />;
  }
  return children;
}

function Protected({ children }: { children: ReactNode }) {
  const { ready, isAuthenticated } = useAuth();
  if (!ready) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg items-center px-4">
        <p className="text-[var(--muted)]">Loading…</p>
      </main>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export function App() {
  return (
    <AuthProvider>
      <OfflineBanner />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-phone" element={<VerifyPhonePage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/health" element={<HealthPage />} />
        <Route path="/p/:token" element={<ParentReportPage />} />

        {/* ERP shell: dashboard, classes, admin, roster/reports */}
        <Route
          element={
            <Protected>
              <RoleShell />
            </Protected>
          }
        >
          <Route path="/" element={<HomePage />} />
          <Route path="/classes" element={<ClassesPage />} />
          <Route
            path="/students"
            element={
              <TeachersOnly>
                <StudentsHubPage />
              </TeachersOnly>
            }
          />
          <Route
            path="/attendance"
            element={
              <TeachersOnly>
                <AttendanceHubPage />
              </TeachersOnly>
            }
          />
          <Route
            path="/marking"
            element={
              <TeachersOnly>
                <MarkingHubPage />
              </TeachersOnly>
            }
          />
          <Route
            path="/homework"
            element={
              <TeachersOnly>
                <HomeworkHubPage />
              </TeachersOnly>
            }
          />
          <Route
            path="/performance"
            element={
              <TeachersOnly>
                <PerformancePage />
              </TeachersOnly>
            }
          />
          <Route
            path="/reports"
            element={
              <TeachersOnly>
                <ReportsHubPage />
              </TeachersOnly>
            }
          />
          <Route
            path="/calendar"
            element={
              <TeachersOnly>
                <CalendarPage />
              </TeachersOnly>
            }
          />
          <Route
            path="/defaulters"
            element={
              <TeachersOnly>
                <DefaultersHubPage />
              </TeachersOnly>
            }
          />
          <Route
            path="/notifications"
            element={
              <TeachersOnly>
                <NotificationsPage />
              </TeachersOnly>
            }
          />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/admin/schools" element={<AdminSchoolsPage />} />
          <Route
            path="/classes/:classId/students"
            element={<StudentsPage />}
          />
          <Route
            path="/classes/:classId/defaulters"
            element={<DefaultersPage />}
          />
          <Route
            path="/classes/:classId/students/:studentId/report"
            element={<StudentReportPage />}
          />
          <Route path="/classes/:classId/report" element={<ClassReportPage />} />
        </Route>

        {/* Marking mode: full-width, no sidebar chrome */}
        <Route
          path="/classes/:classId/grid"
          element={
            <Protected>
              <TickGridPage />
            </Protected>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
