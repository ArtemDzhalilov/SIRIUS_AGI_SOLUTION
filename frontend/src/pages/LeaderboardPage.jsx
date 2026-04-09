import { useEffect, useMemo, useState } from "react";

import { apiClient } from "../shared/api/client";
import { useAuth } from "../shared/auth/AuthContext";
import { formatPercent, formatRating } from "../shared/lib/format";
import { EmptyState } from "../shared/ui/EmptyState";
import { ErrorBanner, LoadingBlock } from "../shared/ui/Feedback";
import { PageShell } from "../shared/ui/PageShell";
import { ScoreBar } from "../shared/ui/ScoreBar";

export function LeaderboardPage() {
  const { token, user } = useAuth();
  const [state, setState] = useState({ items: null, error: "" });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const items = await apiClient.getLeaderboard(token);
        if (active) {
          setState({ items, error: "" });
        }
      } catch (error) {
        if (active) {
          setState({ items: [], error: error.message });
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [token]);

  const podium = useMemo(() => (state.items ?? []).slice(0, 3), [state.items]);

  return (
    <PageShell
      eyebrow="Leaderboard"
      title="Рейтинг студентов"
      description="Экран показывает не только места, но и объясняет, за счет каких сигналов поднимается лидерборд."
    >
      <ErrorBanner message={state.error} />
      {!state.items ? (
        <LoadingBlock label="Собираю рейтинг и бейджи..." />
      ) : (
        <>
          {podium.length > 0 ? (
            <section className="leaderboard-podium">
              {podium.map((item, index) => (
                <article className={`glass-card podium-card podium-rank-${index + 1}`} key={item.user_id}>
                  <span className="podium-rank">#{index + 1}</span>
                  <strong>{item.full_name}</strong>
                  <small>{item.skills.join(", ") || "Навыки не заполнены"}</small>
                  <ScoreBar label="Рейтинг" value={item.rating_score} max={140} formatValue={formatRating} tone="success" />
                  <ScoreBar label="Своевременность" value={item.on_time_ratio} max={1} formatValue={formatPercent} tone="info" />
                  <div className="chip-row">
                    {(item.achievements ?? []).slice(0, 3).map((achievement) => (
                      <span className="skill-chip" key={achievement}>
                        {achievement}
                      </span>
                    ))}
                  </div>
                  <div className="metric-inline">
                    <span>{item.points_total} pts</span>
                    <span>{item.tasks_completed} задач</span>
                  </div>
                </article>
              ))}
            </section>
          ) : null}

          <section className="glass-card">
            <div className="section-head">
              <h2>Полная таблица</h2>
              <small>Текущий пользователь подсвечен, чтобы demo-flow было видно сразу.</small>
            </div>
            <div className="compact-list">
              {state.items.length === 0 ? (
                <EmptyState
                  title="Лидерборд пуст"
                  description="После завершения первой задачи здесь появится рейтинг студентов."
                />
              ) : (
                state.items.map((item, index) => (
                  <div
                    className={`list-row leaderboard-row${item.user_id === user.id ? " leaderboard-row-current" : ""}`}
                    key={item.user_id}
                  >
                    <div>
                      <strong>
                        #{index + 1} {item.full_name}
                      </strong>
                      <small>
                        {item.skills.join(", ") || "Навыки не заполнены"}
                        {" · "}
                        {item.achievements.length} достиж.
                      </small>
                    </div>
                    <div className="metric-column">
                      <strong>{formatRating(item.rating_score)}</strong>
                      <small>{item.points_total} pts</small>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </>
      )}
    </PageShell>
  );
}
