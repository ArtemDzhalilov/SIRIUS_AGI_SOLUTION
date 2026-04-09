# Campus Tasks

Campus Tasks is a demo-ready MVP for distributing campus tasks between staff and students. The project covers the full lifecycle: task creation, moderation, student applications, executor selection, submission, review, points, achievements, recommendations, profiles and leaderboard.

## Что входит в MVP

- FastAPI backend c RBAC, CRUD задач, moderation flow, applications, messages, submissions, reviews, points, recommendations and Swagger.
- React + Vite frontend c role-aware navigation, workspace задач, admin panel, leaderboard, profile and recommendations.
- Demo data for staff, admins and several student personas.
- Docker Compose stack with PostgreSQL.
- Contract docs from stage 0 in `docs/stage-0/`.

## Архитектура

Краткая схема и описание модулей вынесены в [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Demo accounts

### Students

- `student@university.local` - универсальный student profile с design + analytics skills.
- `student2@university.local` - аналитик, сильный матч для data/dashboard задач.
- `student3@university.local` - контентный студент для текстов, лендингов и коммуникаций.
- `student4@university.local` - research profile для реестров и fact-checking задач.

### Staff

- `staff@university.local` - основной сотрудник, создаёт и принимает задачи.
- `coordinator@university.local` - второй сотрудник для демонстрации нескольких owners.

### Admin

- `admin@university.local` - модерация, роли, кейсы и аудит.

## Что уже подготовлено для демо

- задачи разных категорий и статусов;
- pending moderation queue;
- in-selection и in-progress workspace;
- revision requested сценарий;
- completed кейсы с баллами, рейтингом и достижениями;
- recommendation matches для студентов и сотрудников.

## Локальный запуск

1. Скопируй env:

```bash
cp .env.example .env
```

2. Запусти backend:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

3. Во втором терминале запусти frontend:

```bash
cd frontend
npm install
npm run dev
```

4. Открой:

- frontend: `http://localhost:3000`
- backend API: `http://localhost:8000`
- Swagger UI: `http://localhost:8000/docs`
- OpenAPI JSON: `http://localhost:8000/api/v1/openapi.json`

## Запуск через Docker

```bash
cp .env.example .env
docker compose up --build
```

Открыть:

- frontend: `http://localhost:3000`
- backend: `http://localhost:8000`
- Swagger: `http://localhost:8000/docs`

Если база уже была создана раньше и нужно заново увидеть сиды:

```bash
docker compose down -v
docker compose up --build
```

## Ключевой demo flow

1. Войти как `staff@university.local`.
2. Создать задачу или открыть draft/published workspace.
3. Отправить задачу на модерацию.
4. Войти как `admin@university.local` и одобрить задачу в `/admin`.
5. Войти как студент и откликнуться.
6. Вернуться под сотрудником, выбрать исполнителя.
7. Под студентом отправить submission.
8. Под сотрудником принять submission.
9. Проверить `/profile`, `/leaderboard` и `/recommendations`.

## Проверки

Backend:

```bash
cd backend
../.venv-stage1/bin/python -m unittest app.tests.test_stage2_api app.tests.test_backend_verification
```

Frontend:

```bash
cd frontend
npm test
npm run build
```

## Структура проекта

- `backend/` - FastAPI application, DB models, API, services, tests.
- `frontend/` - React application, pages, shared UI, tests.
- `docs/stage-0/` - продуктовые и технические контракты.
- `docs/ARCHITECTURE.md` - краткая архитектура stage 6.

## Полезные ссылки

- project brief: `PROJECT.md`
- execution plan: `PLAN.md`
- stage 0 contracts: `docs/stage-0/README.md`
