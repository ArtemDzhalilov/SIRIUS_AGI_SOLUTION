export const navigationByRole = {
  student: [
    { to: "/", label: "Обзор" },
    { to: "/tasks", label: "Лента задач" },
    { to: "/leaderboard", label: "Лидерборд" },
    { to: "/recommendations", label: "Рекомендации" },
    { to: "/profile", label: "Профиль" },
  ],
  staff: [
    { to: "/", label: "Обзор" },
    { to: "/tasks", label: "Задачи" },
    { to: "/tasks/new", label: "Новая задача" },
    { to: "/leaderboard", label: "Лидерборд" },
    { to: "/recommendations", label: "Рекомендации" },
    { to: "/profile", label: "Профиль" },
  ],
  admin: [
    { to: "/", label: "Обзор" },
    { to: "/tasks", label: "Задачи" },
    { to: "/leaderboard", label: "Лидерборд" },
    { to: "/admin", label: "Админ-панель" },
    { to: "/profile", label: "Профиль" },
  ],
};
