import { Navigate } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";

export function RoleGate({ roles, children }) {
  const { user } = useAuth();
  if (roles?.length && !roles.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}
