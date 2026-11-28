import { canManageSchool } from "@classroom-tracker/shared";
import { useAuth } from "../auth";
import { AdminHomePage } from "./AdminHomePage";
import { DashboardPage } from "./DashboardPage";

export function HomePage() {
  const { user } = useAuth();
  if (user && canManageSchool(user.role)) {
    return <AdminHomePage />;
  }
  return <DashboardPage />;
}
