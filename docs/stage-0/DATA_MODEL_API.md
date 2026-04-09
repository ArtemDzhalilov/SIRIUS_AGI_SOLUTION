# Data Model And API Draft

## 1. Черновая ER-модель

```text
User 1---1 StudentProfile
User 1---N Task(created_by)
User 1---N Application(student_id)
Task 1---N Application
Task 1---N Message
Task 1---N Submission
Task 1---1 Review
Task 1---N ModerationCase
StudentProfile 1---N PointsTransaction
Achievement 1---N UserAchievement
User 1---N UserAchievement
```

## 2. Основные сущности

### 2.1. `users`

| Поле | Тип | Обяз. | Комментарий |
| --- | --- | --- | --- |
| `id` | uuid | yes | primary key |
| `email` | string | yes | unique, university email |
| `full_name` | string | yes | отображаемое имя |
| `role` | enum | yes | `student`, `staff`, `admin` |
| `avatar_url` | string \| null | no | ссылка на аватар |
| `is_active` | bool | yes | soft access flag |
| `created_at` | datetime | yes | служебное поле |
| `updated_at` | datetime | yes | служебное поле |

### 2.2. `student_profiles`

| Поле | Тип | Обяз. | Комментарий |
| --- | --- | --- | --- |
| `id` | uuid | yes | primary key |
| `user_id` | uuid | yes | unique FK -> users |
| `bio` | text \| null | no | короткое описание |
| `skills` | string[] | yes | список навыков |
| `resume_url` | string \| null | no | ссылка на резюме |
| `points_total` | int | yes | агрегат баллов |
| `rating_score` | numeric(6,2) | yes | итоговый рейтинг |
| `tasks_completed` | int | yes | счетчик завершенных задач |
| `on_time_ratio` | numeric(5,2) | yes | доля своевременных задач |
| `positive_reviews_count` | int | yes | число положительных отзывов |
| `created_at` | datetime | yes | служебное поле |
| `updated_at` | datetime | yes | служебное поле |

### 2.3. `tasks`

| Поле | Тип | Обяз. | Комментарий |
| --- | --- | --- | --- |
| `id` | uuid | yes | primary key |
| `title` | string | yes | краткое название |
| `description` | text | yes | полное описание |
| `category` | string | yes | категория задачи |
| `required_skills` | string[] | yes | требуемые навыки |
| `acceptance_criteria` | text | yes | критерии приемки |
| `points_reward` | int | yes | баллы за выполнение |
| `deadline_at` | datetime | yes | дедлайн |
| `status` | enum | yes | по `TASK_LIFECYCLE.md` |
| `created_by` | uuid | yes | FK -> users |
| `selected_executor_id` | uuid \| null | no | FK -> users |
| `moderated_by` | uuid \| null | no | FK -> users |
| `moderated_at` | datetime \| null | no | дата модерации |
| `rejection_reason` | text \| null | no | причина отклонения |
| `cancel_reason` | text \| null | no | причина отмены |
| `created_at` | datetime | yes | служебное поле |
| `updated_at` | datetime | yes | служебное поле |

### 2.4. `applications`

| Поле | Тип | Обяз. | Комментарий |
| --- | --- | --- | --- |
| `id` | uuid | yes | primary key |
| `task_id` | uuid | yes | FK -> tasks |
| `student_id` | uuid | yes | FK -> users |
| `cover_letter` | text | yes | мотивация студента |
| `status` | enum | yes | `pending`, `selected`, `rejected`, `withdrawn` |
| `created_at` | datetime | yes | служебное поле |
| `updated_at` | datetime | yes | служебное поле |

### 2.5. `messages`

| Поле | Тип | Обяз. | Комментарий |
| --- | --- | --- | --- |
| `id` | uuid | yes | primary key |
| `task_id` | uuid | yes | FK -> tasks |
| `author_id` | uuid | yes | FK -> users |
| `body` | text | yes | текст комментария |
| `created_at` | datetime | yes | служебное поле |

### 2.6. `submissions`

| Поле | Тип | Обяз. | Комментарий |
| --- | --- | --- | --- |
| `id` | uuid | yes | primary key |
| `task_id` | uuid | yes | FK -> tasks |
| `student_id` | uuid | yes | FK -> users |
| `content_text` | text \| null | no | текст результата |
| `content_url` | string \| null | no | ссылка на артефакт |
| `comment` | text \| null | no | пояснение к сдаче |
| `revision_round` | int | yes | номер итерации |
| `created_at` | datetime | yes | служебное поле |

### 2.7. `reviews`

| Поле | Тип | Обяз. | Комментарий |
| --- | --- | --- | --- |
| `id` | uuid | yes | primary key |
| `task_id` | uuid | yes | unique FK -> tasks |
| `reviewer_id` | uuid | yes | FK -> users |
| `student_id` | uuid | yes | FK -> users |
| `score` | int | yes | оценка 1..5 |
| `comment` | text | yes | отзыв |
| `is_positive` | bool | yes | агрегат для рейтинга |
| `created_at` | datetime | yes | служебное поле |

### 2.8. `points_transactions`

| Поле | Тип | Обяз. | Комментарий |
| --- | --- | --- | --- |
| `id` | uuid | yes | primary key |
| `student_id` | uuid | yes | FK -> users |
| `task_id` | uuid \| null | no | FK -> tasks |
| `review_id` | uuid \| null | no | FK -> reviews |
| `type` | enum | yes | `task_reward`, `manual_adjustment`, `appeal_resolution` |
| `delta` | int | yes | изменение баллов |
| `reason` | text | yes | объяснение |
| `created_by` | uuid | yes | FK -> users |
| `created_at` | datetime | yes | служебное поле |

### 2.9. `achievements`

| Поле | Тип | Обяз. | Комментарий |
| --- | --- | --- | --- |
| `id` | uuid | yes | primary key |
| `code` | string | yes | unique code |
| `title` | string | yes | название достижения |
| `description` | text | yes | описание |
| `threshold_type` | enum | yes | `points`, `tasks_completed`, `rating_score` |
| `threshold_value` | int | yes | порог |

### 2.10. `user_achievements`

| Поле | Тип | Обяз. | Комментарий |
| --- | --- | --- | --- |
| `id` | uuid | yes | primary key |
| `user_id` | uuid | yes | FK -> users |
| `achievement_id` | uuid | yes | FK -> achievements |
| `awarded_at` | datetime | yes | дата выдачи |

### 2.11. `moderation_cases`

| Поле | Тип | Обяз. | Комментарий |
| --- | --- | --- | --- |
| `id` | uuid | yes | primary key |
| `task_id` | uuid \| null | no | FK -> tasks |
| `opened_by` | uuid | yes | FK -> users |
| `assigned_admin_id` | uuid \| null | no | FK -> users |
| `type` | enum | yes | `task_dispute`, `role_issue`, `points_issue`, `content_report` |
| `status` | enum | yes | `open`, `in_review`, `resolved`, `rejected` |
| `description` | text | yes | описание кейса |
| `resolution` | text \| null | no | решение администратора |
| `created_at` | datetime | yes | служебное поле |
| `updated_at` | datetime | yes | служебное поле |

## 3. Рейтинговая формула MVP

`rating_score = points_total * 0.6 + tasks_completed * 5 + positive_reviews_count * 8 + on_time_ratio * 20`

Упрощения для MVP:

- `on_time_ratio` хранится как число `0..1`;
- лидерборд сортируется по `rating_score desc`, затем по `points_total desc`;
- перерасчет рейтинга выполняется после завершения задачи и после ручной корректировки.

## 4. Рекомендательная логика MVP

Скор рекомендации студенту для задачи:

`recommendation_score = skill_match * 0.7 + normalized_rating * 0.2 + completion_reliability * 0.1`

Где:

- `skill_match` - доля совпавших навыков между `required_skills` и `student_profiles.skills`;
- `normalized_rating` - рейтинг студента, нормализованный в диапазон `0..1`;
- `completion_reliability` - `on_time_ratio`.

Результат используется:

- для сортировки кандидатов в списке откликов;
- для блока "рекомендуемые задачи" у студента;
- как подсказка, но не автоматический выбор исполнителя.

## 5. API draft

### 5.1. Auth

| Method | Path | Назначение |
| --- | --- | --- |
| `POST` | `/auth/demo-login` | логин по email или demo token |
| `GET` | `/auth/me` | получить текущего пользователя |

### 5.2. Tasks

| Method | Path | Назначение |
| --- | --- | --- |
| `GET` | `/tasks` | список задач с фильтрами |
| `POST` | `/tasks` | создать задачу |
| `GET` | `/tasks/{task_id}` | получить карточку задачи |
| `PATCH` | `/tasks/{task_id}` | обновить задачу |
| `POST` | `/tasks/{task_id}/submit-for-moderation` | отправить на модерацию |
| `POST` | `/tasks/{task_id}/cancel` | отменить задачу |

### 5.3. Admin moderation

| Method | Path | Назначение |
| --- | --- | --- |
| `GET` | `/admin/tasks/moderation-queue` | очередь на модерацию |
| `POST` | `/admin/tasks/{task_id}/approve` | одобрить задачу |
| `POST` | `/admin/tasks/{task_id}/reject` | отклонить задачу |

### 5.4. Applications

| Method | Path | Назначение |
| --- | --- | --- |
| `POST` | `/tasks/{task_id}/applications` | создать отклик |
| `GET` | `/tasks/{task_id}/applications` | список откликов по задаче |
| `DELETE` | `/applications/{application_id}` | отозвать отклик |
| `POST` | `/applications/{application_id}/select` | выбрать исполнителя |
| `POST` | `/applications/{application_id}/reject` | отклонить отклик |

### 5.5. Messages and submissions

| Method | Path | Назначение |
| --- | --- | --- |
| `GET` | `/tasks/{task_id}/messages` | список комментариев |
| `POST` | `/tasks/{task_id}/messages` | добавить комментарий |
| `POST` | `/tasks/{task_id}/submissions` | отправить результат |
| `POST` | `/submissions/{submission_id}/request-revision` | вернуть на доработку |
| `POST` | `/submissions/{submission_id}/accept` | принять работу |

### 5.6. Profiles and leaderboard

| Method | Path | Назначение |
| --- | --- | --- |
| `GET` | `/profiles/me` | мой профиль |
| `PATCH` | `/profiles/me` | обновить мой профиль |
| `GET` | `/students/{student_id}` | публичный профиль студента |
| `GET` | `/leaderboard` | рейтинг студентов |
| `GET` | `/recommendations/tasks` | рекомендованные задачи студенту |

### 5.7. Admin users and moderation cases

| Method | Path | Назначение |
| --- | --- | --- |
| `GET` | `/admin/users` | список пользователей |
| `PATCH` | `/admin/users/{user_id}/role` | сменить роль |
| `GET` | `/admin/moderation-cases` | список кейсов |
| `POST` | `/moderation-cases` | создать кейс |
| `PATCH` | `/admin/moderation-cases/{case_id}` | обновить статус или resolution |
| `GET` | `/admin/audit-log` | журнал действий |

## 6. DTO contract draft

### 6.1. `TaskCreate`

```python
class TaskCreate(BaseModel):
    title: str
    description: str
    category: str
    required_skills: list[str] = []
    acceptance_criteria: str
    points_reward: int
    deadline_at: datetime
```

### 6.2. `TaskResponse`

```python
class TaskResponse(BaseModel):
    id: UUID
    title: str
    description: str
    category: str
    required_skills: list[str]
    acceptance_criteria: str
    points_reward: int
    deadline_at: datetime
    status: str
    created_by: UUID
    selected_executor_id: UUID | None
    created_at: datetime
    updated_at: datetime
```

### 6.3. `ApplicationCreate`

```python
class ApplicationCreate(BaseModel):
    cover_letter: str
```

### 6.4. `SubmissionCreate`

```python
class SubmissionCreate(BaseModel):
    content_text: str | None = None
    content_url: str | None = None
    comment: str | None = None
```

### 6.5. `ReviewDecision`

```python
class ReviewDecision(BaseModel):
    comment: str
    score: int = Field(ge=1, le=5)
```

### 6.6. `StudentProfileResponse`

```python
class StudentProfileResponse(BaseModel):
    user_id: UUID
    full_name: str
    bio: str | None
    skills: list[str]
    resume_url: str | None
    points_total: int
    rating_score: float
    tasks_completed: int
    on_time_ratio: float
    positive_reviews_count: int
    achievements: list[str]
```
