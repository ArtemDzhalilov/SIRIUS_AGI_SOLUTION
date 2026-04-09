import { useEffect, useMemo, useState } from "react";

import { apiClient } from "../shared/api/client";
import { useAuth } from "../shared/auth/AuthContext";
import { formatDate, formatPercent, formatRating } from "../shared/lib/format";
import { EmptyState } from "../shared/ui/EmptyState";
import { ErrorBanner, LoadingBlock, SuccessBanner } from "../shared/ui/Feedback";
import { PageShell } from "../shared/ui/PageShell";
import { ScoreBar } from "../shared/ui/ScoreBar";

export function ProfilePage() {
  const { token, user } = useAuth();
  const [state, setState] = useState({
    profile: null,
    points: [],
    error: "",
    success: "",
    saving: false,
  });
  const [form, setForm] = useState({ bio: "", skills: "", resume_url: "" });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [profile, points] = await Promise.all([
          apiClient.getMyProfile(token),
          apiClient.getMyPoints(token),
        ]);
        if (active) {
          setState((current) => ({ ...current, profile, points, error: "" }));
          setForm({
            bio: profile.bio ?? "",
            skills: (profile.skills ?? []).join(", "),
            resume_url: profile.resume_url ?? "",
          });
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
  }, [token]);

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

  async function handleSave(event) {
    event.preventDefault();
    setState((current) => ({ ...current, saving: true, error: "", success: "" }));
    try {
      const profile = await apiClient.updateMyProfile(token, {
        bio: form.bio,
        skills: form.skills.split(",").map((item) => item.trim()).filter(Boolean),
        resume_url: form.resume_url || null,
      });
      setState((current) => ({
        ...current,
        profile,
        saving: false,
        success: "Профиль обновлен.",
      }));
    } catch (error) {
      setState((current) => ({ ...current, saving: false, error: error.message }));
    }
  }

  return (
    <PageShell
      eyebrow="Profile"
      title="Профиль и репутация"
      description="Здесь собраны навыки, история баллов, достижения и сигналы, которые влияют на рейтинг и рекомендации."
    >
      <ErrorBanner message={state.error} />
      <SuccessBanner message={state.success} />
      {!state.profile ? (
        <LoadingBlock label="Загружаю профиль, баллы и достижения..." />
      ) : (
        <>
          <section className="hero-panel hero-panel-compact">
            <div className="hero-copy">
              <span className="eyebrow">Identity</span>
              <h2>{user.full_name}</h2>
              <p>{state.profile.bio || "Пока без bio. Обнови профиль, чтобы рекомендации и доверие к откликам выглядели сильнее."}</p>
              <div className="chip-row">
                {(state.profile.skills ?? []).map((skill) => (
                  <span className="skill-chip" key={skill}>
                    {skill}
                  </span>
                ))}
              </div>
            </div>
            <div className="hero-side">
              <ScoreBar
                label="Прогресс к следующему рубежу"
                value={state.profile.points_total}
                max={nextPointsMilestone}
                formatValue={() =>
                  `${Math.max(nextPointsMilestone - state.profile.points_total, 0)} баллов до ${nextPointsMilestone}`
                }
              />
            </div>
          </section>

          <div className="stat-grid">
            <article className="glass-card metric-card accent-card">
              <span className="metric-label">Баллы</span>
              <strong>{state.profile.points_total}</strong>
              <small>Начисляются за принятые задачи и ручные бонусы.</small>
            </article>
            <article className="glass-card metric-card">
              <span className="metric-label">Рейтинг</span>
              <strong>{formatRating(state.profile.rating_score)}</strong>
              <small>Сводный показатель для лидерборда и matching logic.</small>
            </article>
            <article className="glass-card metric-card">
              <span className="metric-label">Своевременность</span>
              <strong>{formatPercent(state.profile.on_time_ratio)}</strong>
              <small>Отношение задач, сданных до дедлайна.</small>
            </article>
            <article className="glass-card metric-card">
              <span className="metric-label">Достижения</span>
              <strong>{state.profile.achievement_details?.length ?? 0}</strong>
              <small>Открытые бейджи усиливают demo-ощущение прогресса.</small>
            </article>
          </div>

          <div className="panel-grid">
            {user.role === "student" ? (
              <form className="glass-card editor-form" onSubmit={handleSave}>
                <div className="section-head">
                  <h2>Редактирование профиля</h2>
                  <small>Изменения сразу влияют на рекомендации и карточку студента.</small>
                </div>
                <label>
                  Bio
                  <textarea value={form.bio} onChange={(event) => setForm((current) => ({ ...current, bio: event.target.value }))} rows="4" />
                </label>
                <label>
                  Навыки
                  <input value={form.skills} onChange={(event) => setForm((current) => ({ ...current, skills: event.target.value }))} />
                </label>
                <label>
                  Resume URL
                  <input value={form.resume_url} onChange={(event) => setForm((current) => ({ ...current, resume_url: event.target.value }))} />
                </label>
                <button className="primary-button" disabled={state.saving} type="submit">
                  {state.saving ? "Сохраняю..." : "Сохранить"}
                </button>
              </form>
            ) : (
              <section className="glass-card">
                <div className="section-head">
                  <h2>Режим просмотра</h2>
                  <small>Профиль роли `{user.role}` используется как read-only операционный срез.</small>
                </div>
                <p>
                  Редактирование доступно только студентам, но текущий экран всё равно показывает, как backend считает баллы,
                  рейтинг и достижения.
                </p>
              </section>
            )}

            <section className="glass-card">
              <div className="section-head">
                <h2>Репутационный профиль</h2>
                <small>Эти шкалы участвуют в рекомендациях и сортировке лидерборда.</small>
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
                <ScoreBar
                  label="Позитивные отзывы"
                  value={state.profile.positive_reviews_count}
                  max={5}
                  tone="warning"
                />
              </div>
            </section>
          </div>

          <div className="panel-grid">
            <section className="glass-card">
              <div className="section-head">
                <h2>Достижения</h2>
                <small>Система уже умеет присваивать их по баллам, задачам и рейтингу.</small>
              </div>
              {state.profile.achievement_details?.length ? (
                <div className="achievement-grid">
                  {state.profile.achievement_details.map((achievement) => (
                    <article className="achievement-card" key={achievement.code}>
                      <span className="status-pill">Unlocked</span>
                      <strong>{achievement.title}</strong>
                      <p>{achievement.description}</p>
                      <small>Выдано: {formatDate(achievement.awarded_at)}</small>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="Достижения еще не открыты"
                  description="Закрой первую задачу или набери баллы, чтобы открыть бейджи и усилить профиль."
                />
              )}
            </section>

            <section className="glass-card">
              <div className="section-head">
                <h2>История начислений</h2>
                <small>Хронология показывает, откуда растут баллы и рейтинг.</small>
              </div>
              <div className="compact-list">
                {state.points.length === 0 ? (
                  <EmptyState
                    title="Начислений пока нет"
                    description="После первого принятого задания здесь появится история reward-транзакций."
                  />
                ) : (
                  state.points.map((item) => (
                    <div className="list-row" key={item.id}>
                      <div>
                        <strong>{item.delta > 0 ? `+${item.delta}` : item.delta} баллов</strong>
                        <small>{item.reason}</small>
                      </div>
                      <small>{formatDate(item.created_at)}</small>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </PageShell>
  );
}
