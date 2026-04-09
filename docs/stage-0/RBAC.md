# RBAC Contract

## 1. Роли

- `student` - исполнитель задач.
- `staff` - заказчик и приемщик задач.
- `admin` - модератор и оператор платформы.

## 2. Матрица прав

| Действие | Student | Staff | Admin |
| --- | --- | --- | --- |
| Войти в систему | yes | yes | yes |
| Смотреть опубликованные задачи | yes | yes | yes |
| Смотреть свои черновики задач | no | yes | yes |
| Создавать задачу | no | yes | yes |
| Редактировать задачу в `draft` | no | owner | yes |
| Отправлять задачу на модерацию | no | owner | yes |
| Одобрять или отклонять модерацию | no | no | yes |
| Отменять задачу до выбора исполнителя | no | owner | yes |
| Откликаться на задачу | yes | no | no |
| Отзывать свой отклик до выбора исполнителя | yes | no | yes |
| Смотреть отклики по своей задаче | no | owner | yes |
| Выбирать исполнителя | no | owner | yes |
| Отклонять кандидатов | no | owner | yes |
| Писать комментарии в задаче | participant | participant | yes |
| Загружать submission | selected performer | no | yes |
| Возвращать на доработку | no | owner | yes |
| Принимать работу | no | owner | yes |
| Завершать задачу после приемки | no | no | no |
| Смотреть свой профиль | yes | yes | yes |
| Редактировать свой профиль | yes | yes | yes |
| Смотреть чужой профиль студента | limited | limited | yes |
| Смотреть leaderboard | yes | yes | yes |
| Управлять ролями пользователей | no | no | yes |
| Смотреть moderation cases | no | own related | yes |
| Создавать moderation case | own related | own related | yes |
| Смотреть аудит действий | no | no | yes |

Пояснения:

- `owner` - автор задачи.
- `participant` - пользователь, связанный с задачей: автор, выбранный исполнитель, администратор.
- `selected performer` - студент, назначенный исполнителем по задаче.
- `limited` - без приватных полей: email, внутренние заметки, moderation history.

## 3. Явно запрещенные действия

### 3.1. Student

- не может создавать и публиковать задачи;
- не может менять статус задачи напрямую;
- не может смотреть отклики других студентов;
- не может принимать собственную работу;
- не может редактировать чужие профили и роли.

### 3.2. Staff

- не может модерировать свои задачи как администратор;
- не может подавать отклик на задачи;
- не может редактировать чужие задачи, если не является администратором;
- не может менять системные роли пользователей.

### 3.3. Admin

- не должен выступать исполнителем задачи в MVP;
- не должен обходить аудит при ручных корректировках;
- не должен начислять баллы без связанного основания: `task_reward`, `manual_adjustment`, `appeal_resolution`.

## 4. Защищенные endpoint'ы

| Endpoint group | Allowed roles |
| --- | --- |
| `POST /auth/demo-login` | public |
| `GET /tasks` | authenticated |
| `GET /tasks/{task_id}` | authenticated |
| `POST /tasks` | `staff`, `admin` |
| `PATCH /tasks/{task_id}` | task owner in `staff`, `admin` |
| `POST /tasks/{task_id}/submit-for-moderation` | task owner in `staff`, `admin` |
| `POST /admin/tasks/{task_id}/approve` | `admin` |
| `POST /admin/tasks/{task_id}/reject` | `admin` |
| `POST /tasks/{task_id}/cancel` | task owner in `staff`, `admin` |
| `POST /tasks/{task_id}/applications` | `student` |
| `DELETE /applications/{application_id}` | application owner, `admin` |
| `GET /tasks/{task_id}/applications` | task owner in `staff`, `admin` |
| `POST /applications/{application_id}/select` | task owner in `staff`, `admin` |
| `POST /applications/{application_id}/reject` | task owner in `staff`, `admin` |
| `GET /tasks/{task_id}/messages` | task participants, `admin` |
| `POST /tasks/{task_id}/messages` | task participants, `admin` |
| `POST /tasks/{task_id}/submissions` | selected performer, `admin` |
| `POST /submissions/{submission_id}/request-revision` | task owner in `staff`, `admin` |
| `POST /submissions/{submission_id}/accept` | task owner in `staff`, `admin` |
| `GET /profiles/me` | authenticated |
| `PATCH /profiles/me` | authenticated |
| `GET /students/{student_id}` | authenticated |
| `GET /leaderboard` | authenticated |
| `GET /admin/users` | `admin` |
| `PATCH /admin/users/{user_id}/role` | `admin` |
| `GET /admin/moderation-cases` | `admin` |
| `POST /moderation-cases` | authenticated |
| `GET /admin/audit-log` | `admin` |

## 5. UI-экраны по ролям

### 5.1. Student

- лента задач;
- карточка задачи;
- мои отклики;
- мои активные задачи;
- чат/комментарии по задаче;
- отправка результата;
- мой профиль;
- leaderboard.

### 5.2. Staff

- мои задачи;
- конструктор задачи;
- модерационный статус моих задач;
- список откликов по задаче;
- выбор исполнителя;
- проверка submission;
- профиль исполнителя;
- связанные moderation cases.

### 5.3. Admin

- очередь модерации;
- список пользователей;
- изменение ролей;
- просмотр moderation cases;
- аудит действий;
- обзор основных метрик.
