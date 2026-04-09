import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TaskBoardPage } from "../pages/TaskBoardPage";
import { renderWithProviders } from "./testUtils";


vi.mock("../shared/api/client", () => ({
  apiClient: {
    getTasks: vi.fn(),
  },
}));

import { apiClient } from "../shared/api/client";


describe("TaskBoardPage", () => {
  beforeEach(() => {
    window.localStorage.setItem(
      "campus_tasks_auth",
      JSON.stringify({
        token: "demo-token",
        user: {
          id: "1",
          full_name: "Demo Staff",
          email: "staff@university.local",
          role: "staff",
        },
      }),
    );
    apiClient.getTasks.mockResolvedValue({
      items: [
        {
          id: "task-1",
          title: "Подготовить инфографику",
          description: "Нужно сделать визуалы",
          category: "design",
          points_reward: 80,
          deadline_at: "2026-04-10T10:00:00Z",
          status: "published",
        },
      ],
    });
  });

  it("renders tasks and allows changing filters", async () => {
    renderWithProviders(<TaskBoardPage />);

    await waitFor(() => {
      expect(screen.getByText("Подготовить инфографику")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText("Статус"), {
      target: { value: "published" },
    });

    await waitFor(() => {
      expect(apiClient.getTasks).toHaveBeenCalled();
    });

    expect(screen.getByText("Опубликована", { selector: ".status-pill" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Новая задача" })).toBeInTheDocument();
  });

  it("shows backend error when task loading fails", async () => {
    apiClient.getTasks.mockRejectedValueOnce(new Error("Task feed unavailable"));

    renderWithProviders(<TaskBoardPage />);

    await waitFor(() => {
      expect(screen.getByText("Ошибка: Task feed unavailable")).toBeInTheDocument();
    });
  });
});
