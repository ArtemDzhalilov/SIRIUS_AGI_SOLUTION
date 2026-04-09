import { NavLink, Outlet } from "react-router-dom";

import { useAuth } from "../../shared/auth/AuthContext";
import { navigationByRole } from "../../shared/config/navigation";

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigation = navigationByRole[user?.role] ?? [];

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <div className="sidebar-main">
          <div className="brand-block">
            <span className="brand-mark">CT</span>
            <div>
              <strong>Campus Tasks</strong>
              <p>Demo workspace для задач, модерации и рейтинга</p>
            </div>
          </div>

          <nav className="nav-list">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  isActive ? "nav-link nav-link-active" : "nav-link"
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="user-chip">
            <span>{user?.full_name}</span>
            <small>{user?.role}</small>
            <span className="user-mode-pill">demo mode</span>
          </div>
          <button className="secondary-button" onClick={logout} type="button">
            Выйти
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
