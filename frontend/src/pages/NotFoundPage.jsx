import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="login-shell">
      <div className="login-card">
        <span className="eyebrow">404</span>
        <h1>Страница не найдена</h1>
        <p>Маршрут отсутствует в skeleton-приложении.</p>
        <Link className="inline-link" to="/">
          Вернуться на главную
        </Link>
      </div>
    </div>
  );
}
