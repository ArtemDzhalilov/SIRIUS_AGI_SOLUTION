# Architecture Overview

## Контур приложения

Campus Tasks состоит из двух основных приложений:

- `backend/` - FastAPI API c SQLAlchemy ORM и PostgreSQL/SQLite.
- `frontend/` - React + Vite SPA, работающая поверх `api/v1`.

## Backend

Основные слои:

- `app/api/v1/` - HTTP endpoints по доменам: auth, tasks, profiles, public, admin.
- `app/db/models/` - SQLAlchemy модели: users, profiles, tasks, applications, messages, submissions, reviews, points, achievements, moderation cases, audit log.
- `app/services/` - бизнес-логика сериализации, подсчёта метрик, рекомендаций, аудита и сидов.
- `app/tests/` - backend verification suite и end-to-end API tests.

Ключевые доменные потоки:

1. `staff/admin` создаёт `Task`.
2. `admin` переводит задачу из `pending_moderation` в `published`.
3. `student` создаёт `Application`.
4. `staff/admin` выбирает исполнителя.
5. Исполнитель отправляет `Submission`.
6. Сотрудник создаёт `Review`, `PointsTransaction`, завершает `Task`.
7. `StudentProfile` пересчитывается и может получить `Achievement`.

## Frontend

Основные слои:

- `src/app/router.jsx` - маршрутизация и role gates.
- `src/pages/` - экраны MVP: dashboard, board, workspace, profile, leaderboard, recommendations, admin.
- `src/shared/api/client.js` - единый fetch client.
- `src/shared/auth/` - demo login и хранение auth state.
- `src/shared/ui/` - reusable UI blocks: feedback, empty states, score bars, status timeline.

Фронтенд не дублирует бизнес-логику backend, а визуализирует:

- статусы задач;
- score breakdown рекомендаций;
- профили и achievements;
- модерационный и admin workflow.

## Data flow

- frontend получает demo token через `/api/v1/auth/demo-login`;
- token используется в `Authorization: Bearer ...`;
- backend резолвит пользователя по demo-token и применяет RBAC;
- frontend обновляет экраны через повторную загрузку данных после каждого критического действия.

## Demo data strategy

Seed-данные подготавливают:

- несколько student personas;
- два staff-аккаунта;
- admin аккаунт;
- задачи в разных статусах;
- completed кейсы для лидерборда;
- moderation cases;
- recommendation-friendly skills overlap.
