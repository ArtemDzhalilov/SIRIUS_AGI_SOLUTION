import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DashboardPage } from "../pages/DashboardPage";
import { renderWithProviders } from "./testUtils";


vi.mock("../shared/api/client", () => ({
  apiClient: {
    getTasks: vi.fn(),
    getMyProfile: vi.fn(),
    getAdminOverview: vi.fn(),
  },
}));

import { apiClient } from "../shared/api/client";


describe("DashboardPage", () => {
  beforeEach(() => {
    window.localStorage.setItem(
      "campus_tasks_auth",
      JSON.stringify({
        token: "demo-token",
        user: {
          id: "1",
          full_name: "Demo Student",
          email: "student@university.local",
          role: "student",
        },
      }),
    );
    apiClient.getTasks.mockResolvedValue({
      items: [
        {
          id: "task-1",
          title: "Инфографика",
          deadline_at: "2026-04-10T10:00:00Z",
          status: "published",
        },
      ],
    });
    apiClient.getMyProfile.mockResolvedValue({
      points_total: 120,
      rating_score: 74.5,
      tasks_completed: 2,
      on_time_ratio: 1,
      achievement_details: [],
    });
    apiClient.getAdminOverview.mockResolvedValue(null);
  });

  it("renders dashboard metrics and recent tasks", async () => {
    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Операционный обзор MVP")).toBeInTheDocument();
    });

    expect(screen.getByText("120", { selector: ".accent-card strong" })).toBeInTheDocument();
    expect(screen.getByText("Инфографика")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Открыть лидерборд" })).toBeInTheDocument();
  });
});
