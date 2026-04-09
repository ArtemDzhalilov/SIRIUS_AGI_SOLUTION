import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { apiClient } from "../shared/api/client";
import { useAuth } from "../shared/auth/AuthContext";
import { ErrorBanner, SuccessBanner } from "../shared/ui/Feedback";
import { PageShell } from "../shared/ui/PageShell";

const initialForm = {
  title: "",
  description: "",
  category: "analytics",
  required_skills: "python,sql",
  acceptance_criteria: "",
  points_reward: 50,
  deadline_at: "",
};

export function TaskBuilderPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      const created = await apiClient.createTask(token, {
        ...form,
        required_skills: form.required_skills
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        points_reward: Number(form.points_reward),
        deadline_at: new Date(form.deadline_at).toISOString(),
      });
      setSuccess("Задача создана как draft.");
      setTimeout(() => {
        navigate(`/tasks/${created.id}`);
      }, 500);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageShell
      eyebrow="Task Builder"
      title="Создание новой задачи"
      description="Форма готова для демонстрации полного workflow: create draft, moderation, selection, submission и review."
    >
      <ErrorBanner message={error} />
      <SuccessBanner message={success} />
      <form className="editor-form glass-card" onSubmit={handleSubmit}>
        <div className="section-head">
          <h2>Бриф задачи</h2>
          <small>Заполни ключевые поля так, чтобы карточка выглядела убедительно в демо-ленте.</small>
        </div>
        <label>
          Название
          <input value={form.title} onChange={(event) => updateField("title", event.target.value)} required />
        </label>
        <label>
          Описание
          <textarea
            rows="5"
            value={form.description}
            onChange={(event) => updateField("description", event.target.value)}
            required
          />
        </label>
        <div className="filters-grid">
          <label>
            Категория
            <input value={form.category} onChange={(event) => updateField("category", event.target.value)} required />
          </label>
          <label>
            Награда
            <input
              type="number"
              min="10"
              max="500"
              value={form.points_reward}
              onChange={(event) => updateField("points_reward", event.target.value)}
              required
            />
          </label>
          <label>
            Дедлайн
            <input
              type="datetime-local"
              value={form.deadline_at}
              onChange={(event) => updateField("deadline_at", event.target.value)}
              required
            />
          </label>
        </div>
        <label>
          Навыки
          <input
            value={form.required_skills}
            onChange={(event) => updateField("required_skills", event.target.value)}
            placeholder="python, sql, figma"
          />
        </label>
        <label>
          Критерии приёмки
          <textarea
            rows="4"
            value={form.acceptance_criteria}
            onChange={(event) => updateField("acceptance_criteria", event.target.value)}
            required
          />
        </label>
        <div className="info-panel">
          <strong>Подсказка</strong>
          <small>Лучше всего выглядят задачи с конкретным дедлайном, 2-4 навыками и понятными критериями приемки.</small>
        </div>
        <button className="primary-button" disabled={submitting} type="submit">
          {submitting ? "Сохраняю..." : "Создать задачу"}
        </button>
      </form>
    </PageShell>
  );
}
