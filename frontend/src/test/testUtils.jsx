import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { AuthProvider } from "../shared/auth/AuthContext";


export function renderWithProviders(ui, { route = "/", path } = {}) {
  window.history.pushState({}, "Test page", route);
  const content = path ? (
    <Routes>
      <Route element={ui} path={path} />
    </Routes>
  ) : (
    ui
  );

  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>{content}</AuthProvider>
    </MemoryRouter>,
  );
}
