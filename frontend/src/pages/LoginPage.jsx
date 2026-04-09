import { useState } from "react";
import { Navigate } from "react-router-dom";

import { useAuth } from "../shared/auth/AuthContext";

const DEMO_ACCOUNTS = [
  { email: "student@university.local", label: "Студент · Demo Student" },
  { email: "student2@university.local", label: "Студент · Analyst Student" },
  { email: "student3@university.local", label: "Студент · Content Student" },
  { email: "student4@university.local", label: "Студент · Research Student" },
  { email: "staff@university.local", label: "Сотрудник · Demo Staff" },
  { email: "coordinator@university.local", label: "Сотрудник · Program Coordinator" },
  { email: "admin@university.local", label: "Админ · Demo Admin" },
];

export function LoginPage() {
  const { isAuthenticated, login, loading } = useAuth();
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0].email);
  const [error, setError] = useState("");

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const result = await login(email);
    if (!result.ok) {
      setError(result.message ?? "Не удалось выполнить demo login");
    }
  }

  return (
    <div className="login-shell">
      <div className="login-card">
        <span className="eyebrow">Campus Tasks</span>
        <h1>Демо-вход в Campus Tasks</h1>
        <p>
          Выберите один из преднастроенных аккаунтов, чтобы пройти сценарий
          создания задачи, модерации, отклика, сдачи и обновления рейтинга.
        </p>

        <form className="login-form" onSubmit={handleSubmit}>
          <label htmlFor="email">Demo email</label>
          <select
            id="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          >
            {DEMO_ACCOUNTS.map((account) => (
              <option key={account.email} value={account.email}>
                {account.label}
              </option>
            ))}
          </select>

          <button className="primary-button" disabled={loading} type="submit">
            {loading ? "Выполняется вход..." : "Войти"}
          </button>
        </form>

        <div className="demo-accounts-list">
          {DEMO_ACCOUNTS.map((account) => (
            <div className="demo-account-row" key={account.email}>
              <strong>{account.label}</strong>
              <small>{account.email}</small>
            </div>
          ))}
        </div>

        {error ? <div className="error-box">{error}</div> : null}
      </div>
    </div>
  );
}
