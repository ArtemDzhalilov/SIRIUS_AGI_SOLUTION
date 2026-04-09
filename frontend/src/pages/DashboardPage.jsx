import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { apiClient } from "../shared/api/client";
import { useAuth } from "../shared/auth/AuthContext";
import { formatDate, formatPercent, formatRating, titleCaseStatus } from "../shared/lib/format";
import { EmptyState } from "../shared/ui/EmptyState";
import { ErrorBanner, LoadingBlock } from "../shared/ui/Feedback";
import { PageShell } from "../shared/ui/PageShell";
import { ScoreBar } from "../shared/ui/ScoreBar";

const ROLE_PLAYBOOK = {
  student: {
    title: "Следующий шаг: откликнуться на задачу и подняться в рейтинге",
    description: "Лента задач и рекомендации уже показывают, где твои навыки дают лучший матч.",
  },
  staff: {
    title: "Следующий шаг: запустить новую задачу и провести ее через модерацию",
    description: "Система уже поддерживает полный путь от draft до принятой работы.",
  },
  admin: {
    title: "Следующий шаг: разгрузить очередь модерации и проверить спорные кейсы",
    description: "Обзор связывает moderation queue, open cases и аудит в один операционный контур.",
  },
};

export function DashboardPage() {
  const { user, token } = useAuth();
  const [state, setState] = useState({
    tasks: null,
    profile: null,
    overview: null,
    error: "",
  });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [tasks, profile, overview] = await Promise.all([
          apiClient.getTasks(token, { limit: 4 }),
          apiClient.getMyProfile(token),
          user.role === "admin" ? apiClient.getAdminOverview(token) : Promise.resolve(null),
        ]);
        if (active) {
          setState({ tasks: tasks.items, profile, overview, error: "" });
        }
      } catch (error) {
        if (active) {
          setState((current) => ({ ...current, error: error.message }));
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [token, user.role]);

  const rolePlaybook = ROLE_PLAYBOOK[user.role] ?? ROLE_PLAYBOOK.student;
  const nextPointsMilestone = useMemo(() => {
    const currentPoints = state.profile?.points_total ?? 0;
    if (currentPoints < 100) {
      return 100;
    }
    if (currentPoints < 200) {
      return 200;
    }
    return 300;
  }, [state.profile?.points_total]);

  return (
    <PageShell
      eyebrow="Overview"
      title="Операционный обзор MVP"
      description="Главный экран собран под демо: показывает состояние профиля, ближайшие действия и живые задачи из backend."
      actions={<Link className="primary-button button-link" to="/tasks">Открыть задачи</Link>}
    >
      <ErrorBanner message={state.error} />
      {!state.tasks || !state.profile ? (
        <LoadingBlock label="Собираю обзор, профиль и демо-метрики..." />
      ) : (
        <>
          <section className="hero-panel">
            <div className="hero-copy">
              <span className="eyebrow">Demo Flow</span>
              <h2>{rolePlaybook.title}</h2>
              <p>{rolePlaybook.description}</p>
            </div>
            <div className="hero-side">
              <div className="hero-chip">
                <span>Активная роль </span>
                <strong>{user.role}</strong>
              </div>
              <ScoreBar
                label="Прогресс к следующему балльному рубежу"
                value={state.profile.points_total}
                max={nextPointsMilestone}
                formatValue={() =>
                  `${Math.max(nextPointsMilestone - state.profile.points_total, 0)} баллов до ${nextPointsMilestone}`
                }
              />
            </div>
          </section>

          <div className="stat-grid">
            <article className="glass-card metric-card">
              <span className="metric-label">Роль</span>
              <strong>{user.role}</strong>
              <small>Навигация и права уже синхронизированы с RBAC.</small>
            </article>
            <article className="glass-card metric-card accent-card">
              <span className="metric-label">Баллы</span>
              <strong>{state.profile.points_total}</strong>
              <small>{state.profile.achievement_details?.length ?? 0} достижений уже открыто.</small>
            </article>
            <article className="glass-card metric-card">
              <span className="metric-label">Рейтинг</span>
              <strong>{formatRating(state.profile.rating_score)}</strong>
              <small>Собирается из баллов, отзывов и соблюдения дедлайнов.</small>
            </article>
            <article className="glass-card metric-card">
              <span className="metric-label">Завершено задач</span>
              <strong>{state.profile.tasks_completed}</strong>
              <small>{formatPercent(state.profile.on_time_ratio)} задач сданы вовремя.</small>
            </article>
          </div>

          {state.overview ? (
            <div className="stat-grid">
              <article className="glass-card metric-card">
                <span className="metric-label">Очередь модерации</span>
                <strong>{state.overview.moderation_queue}</strong>
                <small>Задачи ждут решения администратора.</small>
              </article>
              <article className="glass-card metric-card">
                <span className="metric-label">Открытые кейсы</span>
                <strong>{state.overview.open_cases}</strong>
                <small>Спорные случаи и обращения пользователей.</small>
              </article>
              <article className="glass-card metric-card">
                <span className="metric-label">Пользователи</span>
                <strong>{state.overview.total_users}</strong>
                <small>Демо-данные уже готовы для показа ролей и сценариев.</small>
              </article>
            </div>
          ) : null}

          <div className="panel-grid dashboard-grid">
            <section className="glass-card">
              <div className="section-head">
                <h2>Последние задачи</h2>
                <small>{state.tasks.length} карточки для быстрого просмотра</small>
              </div>
              <div className="compact-list">
                {state.tasks.length === 0 ? (
                  <EmptyState
                    title="Задач пока нет"
                    description="Создай первую задачу или открой рекомендации, чтобы увидеть следующий шаг."
                  />
                ) : (
                  state.tasks.map((task) => (
                    <Link key={task.id} className="list-row surface-link" to={`/tasks/${task.id}`}>
                      <div>
                        <strong>{task.title}</strong>
                        <small>
                          {formatDate(task.deadline_at)}
                          {" · "}
                          {titleCaseStatus(task.status)}
                        </small>
                      </div>
                      <span className={`status-pill status-${task.status}`}>
                        {titleCaseStatus(task.status)}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            </section>

            <section className="glass-card">
              <div className="section-head">
                <h2>Репутационный профиль</h2>
                <small>Эти метрики двигают рекомендации и лидерборд.</small>
              </div>
              <div className="score-stack">
                <ScoreBar label="Баллы" value={state.profile.points_total} max={Math.max(nextPointsMilestone, 1)} />
                <ScoreBar
                  label="Рейтинг"
                  value={state.profile.rating_score}
                  max={140}
                  formatValue={formatRating}
                  tone="success"
                />
                <ScoreBar
                  label="Своевременность"
                  value={state.profile.on_time_ratio}
                  max={1}
                  formatValue={formatPercent}
                  tone="info"
                />
              </div>
              <div className="action-stack">
                <Link className="secondary-button button-link" to="/profile">
                  Обновить профиль
                </Link>
                <Link className="secondary-button button-link" to="/recommendations">
                  Открыть рекомендации
                </Link>
                <Link className="secondary-button button-link" to="/leaderboard">
                  Открыть лидерборд
                </Link>
                {user.role !== "student" ? (
                  <Link className="secondary-button button-link" to="/tasks/new">
                    Создать задачу
                  </Link>
                ) : null}
                {user.role === "admin" ? (
                  <Link className="secondary-button button-link" to="/admin">
                    Открыть админ-панель
                  </Link>
                ) : null}
              </div>
            </section>
          </div>
        </>
      )}
    </PageShell>
  );
}
