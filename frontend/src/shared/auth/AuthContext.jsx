import { createContext, useContext, useEffect, useState } from "react";

import { apiClient } from "../api/client";

const STORAGE_KEY = "campus_tasks_auth";
const AuthContext = createContext(null);

function loadStoredAuthState() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return { token: null, user: null };
    }
    const parsed = JSON.parse(saved);
    return {
      token: parsed?.token ?? null,
      user: parsed?.user ?? null,
    };
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(loadStoredAuthState);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(authState));
  }, [authState]);

  async function login(email) {
    setLoading(true);
    try {
      const response = await apiClient.demoLogin(email);
      setAuthState({
        token: response.access_token,
        user: response.user,
      });
      return { ok: true };
    } catch (error) {
      return { ok: false, message: error.message };
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    setAuthState({ token: null, user: null });
  }

  async function refreshUser() {
    if (!authState.token) {
      return;
    }
    const user = await apiClient.getCurrentUser(authState.token);
    setAuthState((current) => ({ ...current, user }));
  }

  return (
    <AuthContext.Provider
      value={{
        ...authState,
        loading,
        login,
        logout,
        refreshUser,
        isAuthenticated: Boolean(authState.token),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
