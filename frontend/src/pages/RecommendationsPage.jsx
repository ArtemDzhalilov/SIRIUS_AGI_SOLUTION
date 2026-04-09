import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { apiClient } from "../shared/api/client";
import { useAuth } from "../shared/auth/AuthContext";
import { formatDate, formatPercent, titleCaseStatus } from "../shared/lib/format";
import { EmptyState } from "../shared/ui/EmptyState";
import { ErrorBanner, LoadingBlock } from "../shared/ui/Feedback";
import { PageShell } from "../shared/ui/PageShell";
import { ScoreBar } from "../shared/ui/ScoreBar";

export function RecommendationsPage() {
  const { token, user } = useAuth();
  const [taskId, setTaskId] = useState("");
  const [state, setState] = useState({
    taskRecommendations: null,
    studentRecommendations: [],
    availableTasks: [],
    error: "",
    loadingCandidates: false,
  });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (user.role === "student") {
          const taskRecommendations = await apiClient.getTaskRecommendations(token);
          if (active) {
            setState((current) => ({
              ...current,
              taskRecommendations,
              availableTasks: [],
              error: "",
            }));
          }
          return;
        }
        const tasks = await apiClient.getTasks(token, { limit: 50 });
        const availableTasks = tasks.items.filter((task) => (
          user.role === "admin" ? !["completed", "cancelled", "rejected"].includes(task.status) : task.created_by === user.id
        ));
        if (active) {
          setTaskId(availableTasks[0]?.id ?? "");
          setState((current) => ({
            ...current,
            taskRecommendations: [],
            availableTasks,
            error: "",
          }));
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
  }, [token, user.id, user.role]);

  const selectedTask = useMemo(
    () => state.availableTasks.find((task) => task.id === taskId) ?? null,
    [state.availableTasks, taskId],
  );

  async function handleLoadTaskRecommendations(event) {
    event.preventDefault();
    if (!taskId) {
      return;
    }
    setState((current) => ({ ...current, loadingCandidates: true, error: "" }));
    try {
      const studentRecommendations = await apiClient.getTaskStudentRecommendations(token, taskId);
      setState((current) => ({
        ...current,
        studentRecommendations,
        loadingCandidates: false,
        error: "",
      }));
    } catch (error) {
      setState((current) => ({
        ...current,
        loadingCandidates: false,
        error: error.message,
      }));
    }
  }

  return (
    <PageShell
      eyebrow="Recommendations"
      title="Рекомендации и matching logic"
      description="Экран объясняет, почему студенту показана задача или почему система предлагает конкретного исполнителя."
    >
      <ErrorBanner message={state.error} />
      {user.role === "student" ? (
        !state.taskRecommendations ? (
          <LoadingBlock label="Считаю матч задач под твои навыки и рейтинг..." />
        ) : state.taskRecommendations.length === 0 ? (
          <EmptyState
            title="Пока нет релевантных задач"
            description="Пополни навыки в профиле или дождись публикации новых задач в ленте."
          />
        ) : (
          <div className="recommendation-grid">
            {state.taskRecommendations.map((item) => (
              <article className="glass-card recommendation-card" key={item.task_id}>
                <div className="section-head">
                  <span className={`status-pill status-${item.status}`}>{titleCaseStatus(item.status)}</span>
                  <small>{item.category}</small>
                </div>
                <h2>{item.title}</h2>
                <p>{item.match_reason}</p>
                <div className="metric-inline">
                  <span>{item.points_reward} баллов</span>
                  <span>{formatDate(item.deadline_at)}</span>
                </div>
                <div className="score-stack">
                  <ScoreBar label="Итоговый score" value={item.recommendation_score} max={1} formatValue={formatPercent} />
                  <ScoreBar label="Совпадение навыков" value={item.skill_match} max={1} formatValue={formatPercent} tone="success" />
                  <ScoreBar label="Нормализованный рейтинг" value={item.normalized_rating} max={1} formatValue={formatPercent} tone="info" />
                  <ScoreBar label="Надежность" value={item.completion_reliability} max={1} formatValue={formatPercent} tone="warning" />
                </div>
                <Link className="inline-link" to={`/tasks/${item.task_id}`}>
                  Открыть задачу
                </Link>
              </article>
            ))}
          </div>
        )
      ) : (
        <div className="panel-grid">
          <form className="glass-card editor-form" onSubmit={handleLoadTaskRecommendations}>
            <div className="section-head">
              <h2>Подбор студентов под задачу</h2>
              <small>Выбери задачу и посмотри, как scoring объясняет shortlist.</small>
            </div>
            {state.availableTasks.length === 0 ? (
              <EmptyState
                title="Нет задач для подбора"
                description="Создай задачу или дождись публикации, чтобы открыть подбор исполнителей."
              />
            ) : (
              <>
                <label>
                  Задача
                  <select value={taskId} onChange={(event) => setTaskId(event.target.value)}>
                    {state.availableTasks.map((task) => (
                      <option key={task.id} value={task.id}>
                        {task.title}
                      </option>
                    ))}
                  </select>
                </label>
                {selectedTask ? (
                  <div className="info-panel">
                    <strong>{selectedTask.title}</strong>
                    <small>
                      {selectedTask.category}
                      {" · "}
                      {selectedTask.points_reward} баллов
                      {" · "}
                      {titleCaseStatus(selectedTask.status)}
                    </small>
                  </div>
                ) : null}
                <button className="primary-button" type="submit">
                  Загрузить рекомендации
                </button>
              </>
            )}
          </form>

          <section className="glass-card">
            <div className="section-head">
              <h2>Кандидаты</h2>
              <small>Компоненты score раскрыты прямо в интерфейсе.</small>
            </div>
            {state.loadingCandidates ? (
              <LoadingBlock label="Считаю shortlist студентов..." />
            ) : state.studentRecommendations.length === 0 ? (
              <EmptyState
                title="Сначала выбери задачу"
                description="После запуска подбора здесь появятся кандидаты и объяснение их match score."
              />
            ) : (
              <div className="candidate-list">
                {state.studentRecommendations.map((item) => (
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
                      <ScoreBar label="Совпадение навыков" value={item.skill_match} max={1} formatValue={formatPercent} tone="success" />
                      <ScoreBar label="Рейтинг" value={item.normalized_rating} max={1} formatValue={formatPercent} tone="info" />
                      <ScoreBar label="Надежность" value={item.completion_reliability} max={1} formatValue={formatPercent} tone="warning" />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </PageShell>
  );
}
