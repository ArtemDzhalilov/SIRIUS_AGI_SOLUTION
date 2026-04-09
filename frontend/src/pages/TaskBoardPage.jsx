import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { apiClient } from "../shared/api/client";
import { useAuth } from "../shared/auth/AuthContext";
import { TASK_STATUS_OPTIONS } from "../shared/config/taskStatus";
import { formatDate, getTaskStatusProgress, titleCaseStatus } from "../shared/lib/format";
import { EmptyState } from "../shared/ui/EmptyState";
import { ErrorBanner, LoadingBlock } from "../shared/ui/Feedback";
import { PageShell } from "../shared/ui/PageShell";

const initialFilters = {
  search: "",
  status: "",
  category: "",
  skill: "",
};

export function TaskBoardPage() {
  const { token, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => ({
    ...initialFilters,
    search: searchParams.get("search") ?? "",
    status: searchParams.get("status") ?? "",
    category: searchParams.get("category") ?? "",
    skill: searchParams.get("skill") ?? "",
  }));
  const [state, setState] = useState({ tasks: null, total: 0, error: "" });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await apiClient.getTasks(token, filters);
        if (active) {
          setState({ tasks: response.items, total: response.total, error: "" });
        }
      } catch (error) {
        if (active) {
          setState({ tasks: [], total: 0, error: error.message });
        }
      }
    }
    const nextParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        nextParams.set(key, value);
      }
    });
    setSearchParams(nextParams, { replace: true });
    load();
    return () => {
      active = false;
    };
  }, [filters, setSearchParams, token]);

  const categories = useMemo(() => {
    const source = state.tasks ?? [];
    return [...new Set(source.map((task) => task.category))];
  }, [state.tasks]);

  const hasActiveFilters = Object.values(filters).some(Boolean);

  return (
    <PageShell
      eyebrow="Tasks"
      title="Рабочая лента задач"
      description="Лента собрана под demo-flow: фильтры, статусы, прогресс и быстрый переход в workspace уже работают на живых данных."
      actions={
        user.role !== "student" ? (
          <Link className="primary-button button-link" to="/tasks/new">
            Новая задача
          </Link>
        ) : null
      }
    >
      <ErrorBanner message={state.error} />
      <section className="glass-card filter-panel">
        <div className="section-head">
          <h2>Фильтры</h2>
          <small>
            {state.tasks ? `Показано ${state.tasks.length} из ${state.total}` : "Обновляю выдачу"}
          </small>
        </div>
        <div className="filters-grid">
          <label>
            Поиск
            <input
              value={filters.search}
              onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
              placeholder="Название или описание"
            />
          </label>
          <label>
            Статус
            <select
              value={filters.status}
              onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
            >
              <option value="">Все</option>
              {TASK_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {titleCaseStatus(status)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Категория
            <select
              value={filters.category}
              onChange={(event) => setFilters((current) => ({ ...current, category: event.target.value }))}
            >
              <option value="">Все</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label>
            Навык
            <input
              value={filters.skill}
              onChange={(event) => setFilters((current) => ({ ...current, skill: event.target.value }))}
              placeholder="python, figma..."
            />
          </label>
        </div>
      </section>

      {!state.tasks ? (
        <LoadingBlock label="Подгружаю карточки задач..." />
      ) : state.tasks.length === 0 ? (
        <EmptyState
          title="Под фильтры ничего не нашлось"
          description={
            hasActiveFilters
              ? "Сбрось часть фильтров или попробуй другой навык, статус или категорию."
              : "Когда сотрудники и администраторы добавят задачи, они появятся здесь."
          }
          action={
            hasActiveFilters ? (
              <button
                className="secondary-button"
                onClick={() => setFilters(initialFilters)}
                type="button"
              >
                Сбросить фильтры
              </button>
            ) : null
          }
        />
      ) : (
        <div className="task-grid">
          {state.tasks.map((task) => (
            <article className="task-card polished-task-card" key={task.id}>
              <div className="section-head">
                <span className={`status-pill status-${task.status}`}>
                  {titleCaseStatus(task.status)}
                </span>
                <small>{task.category}</small>
              </div>
              <h2>{task.title}</h2>
              <p>{task.description}</p>
              <div className="task-progress-line" aria-hidden="true">
                <span style={{ width: `${getTaskStatusProgress(task.status)}%` }} />
              </div>
              <div className="chip-row">
                {(task.required_skills ?? []).map((skill) => (
                  <span className="skill-chip" key={skill}>
                    {skill}
                  </span>
                ))}
              </div>
              <div className="meta-row">
                <span>{task.points_reward} баллов</span>
                <span>{formatDate(task.deadline_at)}</span>
              </div>
              <Link className="inline-link" to={`/tasks/${task.id}`}>
                Открыть карточку
              </Link>
            </article>
          ))}
        </div>
      )}
    </PageShell>
  );
}
