import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LoginPage } from "../pages/LoginPage";
import { renderWithProviders } from "./testUtils";


vi.mock("../shared/api/client", () => ({
  apiClient: {
    demoLogin: vi.fn(),
  },
}));

import { apiClient } from "../shared/api/client";


describe("LoginPage", () => {
  beforeEach(() => {
    window.localStorage.removeItem("campus_tasks_auth");
  });

  it("shows backend error during login failure", async () => {
    apiClient.demoLogin.mockRejectedValue(new Error("Demo user not found"));

    renderWithProviders(<LoginPage />, { route: "/login" });

    fireEvent.click(screen.getByRole("button", { name: "Войти" }));

    await waitFor(() => {
      expect(screen.getByText("Demo user not found")).toBeInTheDocument();
    });
  });
});
