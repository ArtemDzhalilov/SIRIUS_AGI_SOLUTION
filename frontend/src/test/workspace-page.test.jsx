import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TaskWorkspacePage } from "../pages/TaskWorkspacePage";
import { renderWithProviders } from "./testUtils";


vi.mock("../shared/api/client", () => ({
  apiClient: {
    getTask: vi.fn(),
    listMessages: vi.fn(),
    createApplication: vi.fn(),
    listApplications: vi.fn(),
    getTaskStudentRecommendations: vi.fn(),
    submitTaskForModeration: vi.fn(),
    cancelTask: vi.fn(),
    withdrawApplication: vi.fn(),
    createMessage: vi.fn(),
    selectApplication: vi.fn(),
    rejectApplication: vi.fn(),
    createSubmission: vi.fn(),
    requestRevision: vi.fn(),
    acceptSubmission: vi.fn(),
  },
}));

import { apiClient } from "../shared/api/client";


describe("TaskWorkspacePage", () => {
  beforeEach(() => {
    window.localStorage.setItem(
      "campus_tasks_auth",
      JSON.stringify({
        token: "demo-token",
        user: {
          id: "student-1",
          full_name: "Demo Student",
          email: "student@university.local",
          role: "student",
        },
      }),
    );
    apiClient.getTask.mockResolvedValue({
      id: "task-1",
      title: "Тестовая задача",
      description: "Описание задачи",
      category: "analytics",
      required_skills: ["python"],
      acceptance_criteria: "Сдать результат",
      points_reward: 90,
      deadline_at: "2026-04-10T10:00:00Z",
      status: "published",
      created_by: "staff-1",
      selected_executor_id: null,
      latest_submission_id: null,
      viewer_application_id: null,
      viewer_application_status: null,
      applications_count: 0,
      messages_count: 0,
    });
    apiClient.listMessages.mockResolvedValue([]);
    apiClient.createApplication.mockResolvedValue({ id: "application-1" });
    apiClient.listApplications.mockResolvedValue([]);
    apiClient.getTaskStudentRecommendations.mockResolvedValue([]);
  });

  it("renders status and allows student to apply", async () => {
    renderWithProviders(<TaskWorkspacePage />, {
      route: "/tasks/task-1",
      path: "/tasks/:taskId",
    });

    await waitFor(() => {
      expect(screen.getByText("Тестовая задача")).toBeInTheDocument();
    });

    expect(screen.getByText("Опубликована", { selector: ".workspace-hero-main .status-pill" })).toBeInTheDocument();

    fireEvent.change(
      screen.getByPlaceholderText("Коротко опишите, почему вы подходите на задачу"),
      { target: { value: "Я подхожу по навыкам." } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Откликнуться" }));

    await waitFor(() => {
      expect(apiClient.createApplication).toHaveBeenCalledWith(
        "demo-token",
        "task-1",
        "Я подхожу по навыкам.",
      );
    });
  });
});
