import { createBrowserRouter } from "react-router-dom";

import { AppLayout } from "../widgets/layout/AppLayout";
import { AdminPage } from "../pages/AdminPage";
import { DashboardPage } from "../pages/DashboardPage";
import { LoginPage } from "../pages/LoginPage";
import { LeaderboardPage } from "../pages/LeaderboardPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { ProfilePage } from "../pages/ProfilePage";
import { RecommendationsPage } from "../pages/RecommendationsPage";
import { TaskBoardPage } from "../pages/TaskBoardPage";
import { TaskBuilderPage } from "../pages/TaskBuilderPage";
import { TaskWorkspacePage } from "../pages/TaskWorkspacePage";
import { ProtectedRoute } from "../shared/auth/ProtectedRoute";
import { RoleGate } from "../shared/ui/RoleGate";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "tasks", element: <TaskBoardPage /> },
      {
        path: "tasks/new",
        element: (
          <RoleGate roles={["staff", "admin"]}>
            <TaskBuilderPage />
          </RoleGate>
        ),
      },
      { path: "tasks/:taskId", element: <TaskWorkspacePage /> },
      { path: "leaderboard", element: <LeaderboardPage /> },
      { path: "profile", element: <ProfilePage /> },
      { path: "recommendations", element: <RecommendationsPage /> },
      {
        path: "admin",
        element: (
          <RoleGate roles={["admin"]}>
            <AdminPage />
          </RoleGate>
        ),
      },
    ],
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);
