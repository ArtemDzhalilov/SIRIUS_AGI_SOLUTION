# Technical Contracts

## 1. Предлагаемая структура каталогов

```text
backend/
  app/
    api/
      v1/
        auth.py
        tasks.py
        applications.py
        submissions.py
        profiles.py
        admin.py
    core/
      config.py
      security.py
      errors.py
      permissions.py
    db/
      base.py
      session.py
      models/
    schemas/
    services/
    repositories/
    seeds/
    tests/
  alembic/
frontend/
  src/
    app/
    pages/
    widgets/
    features/
    entities/
    shared/
  public/
docs/
  stage-0/
docker-compose.yml
.env.example
```

## 2. Правила именования

### 2.1. Backend

- SQLAlchemy модели именуются в `PascalCase`, таблицы в `snake_case` во множественном числе;
- Pydantic-схемы именуются как `EntityAction`, например `TaskCreate`, `TaskUpdate`, `TaskResponse`;
- service-классы именуются как `TaskService`, `ProfileService`;
- enum-ы выносятся в отдельные модули `enums.py`.

### 2.2. Frontend

- React-компоненты именуются в `PascalCase`;
- файлы feature-layer именуются в `kebab-case`;
- API client функции именуются как `getTasks`, `createTask`, `submitTaskForModeration`.

## 3. Контракт авторизации

Для MVP используется demo auth:

- логин по email из seed-данных;
- backend выдает access token или session stub;
- frontend хранит токен локально;
- роль и базовый профиль возвращаются из `/auth/me`.

Минимальная форма ответа:

```json
{
  "access_token": "demo-token",
  "token_type": "bearer",
  "user": {
    "id": "uuid",
    "email": "student@university.local",
    "full_name": "Demo Student",
    "role": "student"
  }
}
```

## 4. Формат ошибок API

Единый формат ошибки:

```json
{
  "error": {
    "code": "TASK_STATUS_INVALID",
    "message": "Task cannot be submitted from current status",
    "details": {
      "current_status": "draft",
      "expected_statuses": ["in_progress", "revision_requested"]
    },
    "request_id": "uuid"
  }
}
```

Правила:

- `code` обязателен и стабилен для frontend;
- `message` читабелен для разработчика;
- `details` опционален, но обязателен для validation errors;
- `request_id` добавляется middleware для трассировки.

## 5. Формат seed-данных

Seed должен создавать:

- минимум 1 администратора;
- минимум 2 сотрудников;
- минимум 5 студентов;
- минимум 6 задач в разных статусах;
- отклики, submissions, reviews и achievements;
- один открытый moderation case.

Формат seed-файла:

```json
{
  "users": [],
  "student_profiles": [],
  "tasks": [],
  "applications": [],
  "messages": [],
  "submissions": [],
  "reviews": [],
  "points_transactions": [],
  "achievements": [],
  "user_achievements": [],
  "moderation_cases": []
}
```

## 6. Формат env-переменных

Минимальный набор:

```dotenv
APP_ENV=local
APP_HOST=0.0.0.0
APP_PORT=8000
SECRET_KEY=change-me
ACCESS_TOKEN_EXPIRE_MINUTES=1440
DATABASE_URL=postgresql+psycopg://postgres:postgres@db:5432/campus_tasks
FRONTEND_URL=http://localhost:3000
SEED_ON_START=false
```

## 7. Контракт pagination и filtering

Все list endpoint'ы должны поддерживать:

- `limit` default `20`, max `100`;
- `offset` default `0`;
- `sort_by`;
- `sort_order` in `asc`, `desc`.

Для `/tasks` обязательны фильтры:

- `status`;
- `category`;
- `skill`;
- `deadline_from`;
- `deadline_to`;
- `search`.

## 8. Контракт аудита

Каждое критическое действие должно писать запись в audit log:

- создание и редактирование задачи;
- отправка на модерацию;
- решение модератора;
- выбор исполнителя;
- отправка submission;
- возврат на доработку;
- приемка результата;
- ручная корректировка роли или баллов.
