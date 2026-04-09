import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";

import { apiClient } from "../shared/api/client";
import { useAuth } from "../shared/auth/AuthContext";
import { formatDate, formatPercent, getTaskStatusProgress, isTerminalStatus, titleCaseStatus } from "../shared/lib/format";
import { EmptyState } from "../shared/ui/EmptyState";
import { ErrorBanner, LoadingBlock, SuccessBanner } from "../shared/ui/Feedback";
import { PageShell } from "../shared/ui/PageShell";
import { ScoreBar } from "../shared/ui/ScoreBar";
import { TaskStatusTimeline } from "../shared/ui/TaskStatusTimeline";

export function TaskWorkspacePage() {
  const { taskId } = useParams();
  const { token, user } = useAuth();
  const [state, setState] = useState({
    task: null,
    applications: [],
    messages: [],
    recommendations: [],
    error: "",
    success: "",
    loading: true,
  });
  const [messageBody, setMessageBody] = useState("");
  const [applicationBody, setApplicationBody] = useState("");
  const [submissionText, setSubmissionText] = useState("");

  const isOwner = state.task && state.task.created_by === user.id;
  const isSelectedPerformer = state.task && state.task.selected_executor_id === user.id;
  const canManageTask = user.role === "admin" || isOwner;
  const canApply = user.role === "student" && ["published", "in_selection"].includes(state.task?.status);
  const latestSubmissionId = state.task?.latest_submission_id;
  const viewerApplicationId = state.task?.viewer_application_id;
  const viewerApplicationStatus = state.task?.viewer_application_status;

  async function loadWorkspace() {
    setState((current) => ({ ...current, loading: true, error: "" }));
    try {
      const task = await apiClient.getTask(token, taskId);
      const fetchedIsOwner = task.created_by === user.id;
      const fetchedCanManageTask = user.role === "admin" || fetchedIsOwner;
      const requests = [apiClient.listMessages(token, taskId)];
      if (fetchedCanManageTask) {
        requests.push(apiClient.listApplications(token, taskId));
      } else {
        requests.push(Promise.resolve([]));
      }
      if (user.role !== "student" && fetchedCanManageTask) {
        requests.push(apiClient.getTaskStudentRecommendations(token, taskId));
      } else {
        requests.push(Promise.resolve([]));
      }
      const [messages, applications, recommendations] = await Promise.all(requests);
      setState({
        task,
        messages,
        applications,
        recommendations,
        error: "",
        success: "",
        loading: false,
      });
    } catch (error) {
      setState((current) => ({
        ...current,
        loading: false,
        error: error.message,
      }));
    }
  }

  useEffect(() => {
    loadWorkspace();
  }, [taskId]);

  const currentApplication = useMemo(() => {
    if (!viewerApplicationId) {
      return null;
    }
    return {
      id: viewerApplicationId,
      status: viewerApplicationStatus,
    };
  }, [viewerApplicationId, viewerApplicationStatus]);

  async function performAction(action) {
    try {
      await action();
      await loadWorkspace();
      setState((current) => ({ ...current, success: "Действие выполнено." }));
    } catch (error) {
      setState((current) => ({ ...current, error: error.message }));
    }
  }

  return (
    <PageShell
      eyebrow="Workspace"
      title={state.task ? state.task.title : `Task ${taskId}`}
      description="Карточка задачи показывает весь реальный путь: статусы, коммуникацию, отклики, submission flow и review."
    >
      <ErrorBanner message={state.error} />
      <SuccessBanner message={state.success} />
      {state.loading || !state.task ? (
        <LoadingBlock label="Собираю workspace задачи..." />
      ) : (
        <>
          <section className="glass-card workspace-hero">
            <div className="workspace-hero-main">
              <div className="section-head">
                <span className={`status-pill status-${state.task.status}`}>
                  {titleCaseStatus(state.task.status)}
                </span>
                <small>{state.task.category}</small>
              </div>
              <p>{state.task.description}</p>
              <div className="task-progress-line" aria-hidden="true">
                <span style={{ width: `${getTaskStatusProgress(state.task.status)}%` }} />
              </div>
              <div className="chip-row">
                {(state.task.required_skills ?? []).map((skill) => (
                  <span className="skill-chip" key={skill}>
                    {skill}
                  </span>
                ))}
              </div>
              <div className="meta-row">
                <span>Награда: {state.task.points_reward} баллов</span>
                <span>Дедлайн: {formatDate(state.task.deadline_at)}</span>
                <span>Критерии: {state.task.acceptance_criteria}</span>
              </div>
            </div>
            <div className="workspace-hero-side">
              <TaskStatusTimeline status={state.task.status} />
              <div className="mini-stat-grid">
                <div className="mini-stat">
                  <span>Отклики</span>
                  <strong>{state.task.applications_count}</strong>
                </div>
                <div className="mini-stat">
                  <span>Сообщения</span>
                  <strong>{state.task.messages_count}</strong>
                </div>
              </div>
            </div>
          </section>

          <div className="panel-grid workspace-grid">
            <section className="glass-card">
              <div className="section-head">
                <h2>Управление задачей</h2>
                <small>Роли уже ограничивают доступ к действиям и workflow.</small>
              </div>
              <div className="action-stack">
                {canManageTask && state.task.status === "draft" ? (
                  <button className="secondary-button" onClick={() => performAction(() => apiClient.submitTaskForModeration(token, taskId))} type="button">
                    Отправить на модерацию
                  </button>
                ) : null}
                {canManageTask && ["published", "in_selection", "in_progress", "revision_requested"].includes(state.task.status) ? (
                  <button
                    className="secondary-button"
                    onClick={() => {
                      const reason = window.prompt("Причина отмены");
                      if (reason) {
                        performAction(() => apiClient.cancelTask(token, taskId, reason));
                      }
                    }}
                    type="button"
                  >
                    Отменить задачу
                  </button>
                ) : null}
                {canApply && !currentApplication ? (
                  <div className="editor-form">
                    <textarea
                      rows="3"
                      value={applicationBody}
                      onChange={(event) => setApplicationBody(event.target.value)}
                      placeholder="Коротко опишите, почему вы подходите на задачу"
                    />
                    <button
                      className="primary-button"
                      onClick={() => performAction(() => apiClient.createApplication(token, taskId, applicationBody))}
                      type="button"
                    >
                      Откликнуться
                    </button>
                  </div>
                ) : null}
                {currentApplication ? (
                  <div className="info-panel">
                    <strong>Мой отклик</strong>
                    <small>Статус: {titleCaseStatus(currentApplication.status)}</small>
                  </div>
                ) : null}
                {currentApplication && currentApplication.status !== "selected" ? (
                  <button
                    className="secondary-button"
                    onClick={() => performAction(() => apiClient.withdrawApplication(token, currentApplication.id))}
                    type="button"
                  >
                    Отозвать отклик
                  </button>
                ) : null}
                {(isSelectedPerformer || user.role === "admin") && ["in_progress", "revision_requested"].includes(state.task.status) ? (
                  <div className="editor-form">
                    <textarea
                      rows="4"
                      value={submissionText}
                      onChange={(event) => setSubmissionText(event.target.value)}
                      placeholder="Описание результата работы"
                    />
                    <button
                      className="primary-button"
                      onClick={() => performAction(() => apiClient.createSubmission(token, taskId, { content_text: submissionText }))}
                      type="button"
                    >
                      Отправить результат
                    </button>
                  </div>
                ) : null}
                {(canManageTask || user.role === "admin") && state.task.status === "submitted" && latestSubmissionId ? (
                  <div className="action-stack">
                    <button
                      className="secondary-button"
                      onClick={() => {
                        const comment = window.prompt("Комментарий для доработки");
                        if (comment) {
                          performAction(() =>
                            apiClient.requestRevision(token, latestSubmissionId, {
                              comment,
                              score: 3,
                            }),
                          );
                        }
                      }}
                      type="button"
                    >
                      Запросить доработку
                    </button>
                    <button
                      className="primary-button"
                      onClick={() => {
                        const comment = window.prompt("Комментарий к приёмке");
                        const score = Number(window.prompt("Оценка 1..5", "5") ?? "5");
                        if (comment) {
                          performAction(() => apiClient.acceptSubmission(token, latestSubmissionId, { comment, score }));
                        }
                      }}
                      type="button"
                    >
                      Принять результат
                    </button>
                  </div>
                ) : null}
              </div>
            </section>

            <section className="glass-card">
              <div className="section-head">
                <h2>Коммуникация</h2>
                <small>История обсуждения привязана к задаче и её участникам.</small>
              </div>
              <div className="compact-list">
                {state.messages.length === 0 ? (
                  <EmptyState
                    title="Сообщений пока нет"
                    description="Как только участники начнут обсуждение, здесь появится лента сообщений."
                  />
                ) : (
                  state.messages.map((message) => (
                    <div className="list-row" key={message.id}>
                      <div>
                        <strong>{message.author_name}</strong>
                        <small>{message.body}</small>
                      </div>
                      <small>{formatDate(message.created_at)}</small>
                    </div>
                  ))
                )}
              </div>
              {!isTerminalStatus(state.task.status) ? (
                <div className="editor-form">
                  <textarea rows="3" value={messageBody} onChange={(event) => setMessageBody(event.target.value)} placeholder="Комментарий по задаче" />
                  <button
                    className="secondary-button"
                    onClick={() => performAction(() => apiClient.createMessage(token, taskId, messageBody))}
                    type="button"
                  >
                    Отправить сообщение
                  </button>
                </div>
              ) : null}
            </section>
          </div>

          <div className="panel-grid workspace-grid">
            {(canManageTask || user.role === "admin") ? (
              <section className="glass-card">
                <div className="section-head">
                  <h2>Отклики</h2>
                  <small>Список помогает быстро выбрать исполнителя и отклонить дубли.</small>
                </div>
                {state.applications.length === 0 ? (
                  <EmptyState
                    title="Откликов пока нет"
                    description="После публикации студенты смогут откликнуться, и карточки кандидатов появятся здесь."
                  />
                ) : (
                  <div className="compact-list">
                    {state.applications.map((application) => (
                      <div className="list-row" key={application.id}>
                        <div>
                          <strong>{application.student_name}</strong>
                          <small>{application.cover_letter}</small>
                          <div className="chip-row">
                            {application.student_skills.map((skill) => (
                              <span className="skill-chip" key={skill}>
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="candidate-metrics">
                          <ScoreBar
                            label="Recommendation score"
                            value={application.recommendation_score}
                            max={1}
                            formatValue={formatPercent}
                          />
                          {["published", "in_selection"].includes(state.task.status) ? (
                            <div className="inline-actions">
                              <button
                                className="secondary-button"
                                onClick={() => performAction(() => apiClient.selectApplication(token, application.id))}
                                type="button"
                              >
                                Выбрать
                              </button>
                              <button
                                className="secondary-button"
                                onClick={() => performAction(() => apiClient.rejectApplication(token, application.id))}
                                type="button"
                              >
                                Отклонить
                              </button>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ) : null}

            {(canManageTask || user.role === "admin") ? (
              <section className="glass-card">
                <div className="section-head">
                  <h2>Рекомендованные исполнители</h2>
                  <small>Подсказка по shortlist строится из навыков, рейтинга и надежности.</small>
                </div>
                {state.recommendations.length === 0 ? (
                  <EmptyState
                    title="Подсказки появятся здесь"
                    description="Когда задача подходит под подбор исполнителей, система покажет объяснимый shortlist студентов."
                  />
                ) : (
                  <div className="candidate-list">
                    {state.recommendations.map((item) => (
                      <article className="candidate-card" key={item.student_id}>
                        <div className="section-head">
                          <strong>{item.full_name}</strong>
                          <small>{formatPercent(item.recommendation_score)} score</small>
                        </div>
                        <p>{item.match_reason}</p>
                        <div className="chip-row">
                          {(item.skills ?? []).map((skill) => (
                            <span className="skill-chip" key={skill}>
                              {skill}
                            </span>
                          ))}
                          <span className="skill-chip">{item.achievements_count} достиж.</span>
                        </div>
                        <div className="score-stack">
                          <ScoreBar label="Навыки" value={item.skill_match} max={1} formatValue={formatPercent} tone="success" />
                          <ScoreBar label="Рейтинг" value={item.normalized_rating} max={1} formatValue={formatPercent} tone="info" />
                          <ScoreBar label="Надежность" value={item.completion_reliability} max={1} formatValue={formatPercent} tone="warning" />
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            ) : null}
          </div>
        </>
      )}
    </PageShell>
  );
}
