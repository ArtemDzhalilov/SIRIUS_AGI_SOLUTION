import { useEffect, useState } from "react";

import { apiClient } from "../shared/api/client";
import { useAuth } from "../shared/auth/AuthContext";
import { formatDate, titleCaseStatus } from "../shared/lib/format";
import { EmptyState } from "../shared/ui/EmptyState";
import { ErrorBanner, LoadingBlock, SuccessBanner } from "../shared/ui/Feedback";
import { PageShell } from "../shared/ui/PageShell";

export function AdminPage() {
  const { token } = useAuth();
  const [state, setState] = useState({
    overview: null,
    queue: [],
    users: [],
    cases: [],
    audit: [],
    error: "",
    success: "",
  });

  async function loadAll() {
    try {
      const [overview, queue, users, cases, audit] = await Promise.all([
        apiClient.getAdminOverview(token),
        apiClient.getModerationQueue(token),
        apiClient.getAdminUsers(token),
        apiClient.getModerationCases(token),
        apiClient.getAuditLog(token),
      ]);
      setState({ overview, queue, users, cases, audit, error: "", success: "" });
    } catch (error) {
      setState((current) => ({ ...current, error: error.message }));
    }
  }

  useEffect(() => {
    loadAll();
  }, [token]);

  async function handleModeration(taskId, action) {
    const reason = action === "reject" ? window.prompt("Причина отклонения") : null;
    if (action === "reject" && !reason) {
      return;
    }
    try {
      if (action === "approve") {
        await apiClient.approveTask(token, taskId);
      } else {
        await apiClient.rejectTask(token, taskId, reason);
      }
      await loadAll();
      setState((current) => ({ ...current, success: `Task ${action}ed.` }));
    } catch (error) {
      setState((current) => ({ ...current, error: error.message }));
    }
  }

  async function handleRoleUpdate(userId, role) {
    try {
      await apiClient.updateUserRole(token, userId, role);
      await loadAll();
      setState((current) => ({ ...current, success: "Роль обновлена." }));
    } catch (error) {
      setState((current) => ({ ...current, error: error.message }));
    }
  }

  async function handleCaseUpdate(caseId, status) {
    try {
      await apiClient.updateModerationCase(token, caseId, { status });
      await loadAll();
      setState((current) => ({ ...current, success: "Кейс обновлён." }));
    } catch (error) {
      setState((current) => ({ ...current, error: error.message }));
    }
  }

  return (
    <PageShell
      eyebrow="Admin"
      title="Административный контур"
      description="Панель админа собрана для демонстрации операционного контроля: модерация, кейсы, роли и аудит."
    >
      <ErrorBanner message={state.error} />
      <SuccessBanner message={state.success} />
      {!state.overview ? (
        <LoadingBlock label="Загружаю очередь модерации и аудит..." />
      ) : (
        <>
          <div className="stat-grid">
            <article className="glass-card">
              <span>Очередь модерации</span>
              <strong>{state.overview.moderation_queue}</strong>
            </article>
            <article className="glass-card">
              <span>Открытые кейсы</span>
              <strong>{state.overview.open_cases}</strong>
            </article>
            <article className="glass-card">
              <span>Пользователи</span>
              <strong>{state.overview.total_users}</strong>
            </article>
          </div>

          <div className="panel-grid">
            <section className="glass-card">
              <div className="section-head">
                <h2>Очередь модерации</h2>
                <small>Здесь администратор публикует или отклоняет новые задачи.</small>
              </div>
              <div className="compact-list">
                {state.queue.length === 0 ? (
                  <EmptyState title="Очередь пуста" description="Все новые задачи уже разобраны." />
                ) : (
                  state.queue.map((task) => (
                    <div className="list-row" key={task.id}>
                      <div>
                        <strong>{task.title}</strong>
                        <small>
                          {task.category}
                          {" · "}
                          {titleCaseStatus(task.status)}
                        </small>
                      </div>
                      <div className="inline-actions">
                        <button className="secondary-button" onClick={() => handleModeration(task.id, "approve")} type="button">
                          Одобрить
                        </button>
                        <button className="secondary-button" onClick={() => handleModeration(task.id, "reject")} type="button">
                          Отклонить
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="glass-card">
              <div className="section-head">
                <h2>Пользователи</h2>
                <small>Роли можно менять прямо из интерфейса.</small>
              </div>
              <div className="compact-list">
                {state.users.map((user) => (
                  <div className="list-row" key={user.id}>
                    <div>
                      <strong>{user.full_name}</strong>
                      <small>{user.email}</small>
                    </div>
                    <select value={user.role} onChange={(event) => handleRoleUpdate(user.id, event.target.value)}>
                      <option value="student">student</option>
                      <option value="staff">staff</option>
                      <option value="admin">admin</option>
                    </select>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="panel-grid">
            <section className="glass-card">
              <div className="section-head">
                <h2>Moderation cases</h2>
                <small>Открытые и закрытые спорные кейсы.</small>
              </div>
              <div className="compact-list">
                {state.cases.map((item) => (
                  <div className="list-row" key={item.id}>
                    <div>
                      <strong>{item.type}</strong>
                      <small>{item.description}</small>
                    </div>
                    <select value={item.status} onChange={(event) => handleCaseUpdate(item.id, event.target.value)}>
                      <option value="open">open</option>
                      <option value="in_review">in_review</option>
                      <option value="resolved">resolved</option>
                      <option value="rejected">rejected</option>
                    </select>
                  </div>
                ))}
              </div>
            </section>

            <section className="glass-card">
              <div className="section-head">
                <h2>Audit log</h2>
                <small>Последние действия в системе для demo-разбора.</small>
              </div>
              <div className="compact-list">
                {state.audit.slice(0, 8).map((record) => (
                  <div className="list-row" key={record.id}>
                    <div>
                      <strong>{record.action}</strong>
                      <small>{record.entity_type}</small>
                    </div>
                    <small>{formatDate(record.created_at)}</small>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </PageShell>
  );
}
