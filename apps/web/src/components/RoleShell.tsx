import { canManageSchool } from "@classroom-tracker/shared";
import { useAuth } from "../auth";
import { AdminLayout } from "./AdminLayout";
import { TeacherLayout } from "./TeacherLayout";

/** Admin and teachers do not share a navigation shell. */
export function RoleShell() {
  const { user } = useAuth();
  if (user && canManageSchool(user.role)) {
    return <AdminLayout />;
  }
  return <TeacherLayout />;
}
