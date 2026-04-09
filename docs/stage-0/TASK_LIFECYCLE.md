# Task Lifecycle Contract

## 1. Список статусов

| Status | Назначение |
| --- | --- |
| `draft` | задача создана, но еще не отправлена на модерацию |
| `pending_moderation` | ожидает решения администратора |
| `published` | видна в общей ленте и доступна для откликов |
| `in_selection` | по задаче уже есть отклики, идет выбор исполнителя |
| `in_progress` | исполнитель назначен и выполняет задачу |
| `submitted` | исполнитель отправил результат на проверку |
| `revision_requested` | работа возвращена на доработку |
| `accepted` | результат принят сотрудником |
| `completed` | задача закрыта, баллы начислены, отзыв зафиксирован |
| `cancelled` | задача отменена без завершения |
| `rejected` | задача отклонена на модерации |

## 2. State machine

```text
draft
  -> pending_moderation

pending_moderation
  -> published
  -> rejected

published
  -> in_selection
  -> cancelled

in_selection
  -> in_progress
  -> cancelled

in_progress
  -> submitted
  -> cancelled

submitted
  -> revision_requested
  -> accepted

revision_requested
  -> submitted
  -> cancelled

accepted
  -> completed
```

## 3. Таблица переходов

| From | To | Инициатор | Событие |
| --- | --- | --- | --- |
| `draft` | `pending_moderation` | `staff` owner, `admin` | отправка на модерацию |
| `pending_moderation` | `published` | `admin` | одобрение модерации |
| `pending_moderation` | `rejected` | `admin` | отклонение модерации |
| `published` | `in_selection` | system | первый валидный отклик |
| `published` | `cancelled` | `staff` owner, `admin` | отмена задачи |
| `in_selection` | `in_progress` | `staff` owner, `admin` | выбор исполнителя |
| `in_selection` | `cancelled` | `staff` owner, `admin` | отмена задачи |
| `in_progress` | `submitted` | selected `student`, `admin` | отправка результата |
| `in_progress` | `cancelled` | `admin` | административная отмена |
| `submitted` | `revision_requested` | `staff` owner, `admin` | возврат на доработку |
| `submitted` | `accepted` | `staff` owner, `admin` | приемка результата |
| `revision_requested` | `submitted` | selected `student`, `admin` | повторная сдача |
| `revision_requested` | `cancelled` | `admin` | административная отмена |
| `accepted` | `completed` | system | начисление баллов и фиксация review |

## 4. Правила состояния и инварианты

### 4.1. Общие

- у задачи может быть только один `selected_executor_id`;
- у задачи может быть не более одного активного submission со статусом `submitted`;
- только задачи в `published` и `in_selection` доступны для новых откликов;
- отклики запрещены после выбора исполнителя;
- `completed`, `cancelled`, `rejected` являются terminal state;
- переход в terminal state запрещает последующие изменения, кроме админского чтения и аудита.

### 4.2. Для откликов

- первый отклик автоматически переводит задачу из `published` в `in_selection`;
- при выборе исполнителя все остальные отклики переводятся в `rejected`;
- выбранный исполнитель должен иметь отклик со статусом `selected`.

### 4.3. Для submission

- создать submission можно только в `in_progress` или `revision_requested`;
- новый submission закрывает предыдущий revision cycle и увеличивает `revision_round`;
- accept и request-revision допустимы только для последнего submission.

### 4.4. Для начисления баллов

- начисление баллов выполняется один раз при переходе `accepted -> completed`;
- транзакция начисления должна ссылаться на `task_id`, `review_id` и `student_id`;
- повторное начисление по той же задаче запрещено уникальным ограничением.

## 5. Backend validation rules

### 5.1. При создании задачи

- `title` обязателен и имеет длину от 10 до 120 символов;
- `description` обязателен и имеет длину от 30 символов;
- `points_reward` обязателен и находится в диапазоне `10..500`;
- `deadline_at` должен быть позже текущего времени минимум на 24 часа;
- `required_skills` может быть пустым, но должен содержать не более 10 элементов.

### 5.2. При отправке на модерацию

- задача должна иметь заполненные: `title`, `description`, `acceptance_criteria`, `deadline_at`, `points_reward`;
- статус задачи должен быть `draft`;
- у задачи не должно быть `selected_executor_id`.

### 5.3. При публикации

- публикация возможна только из `pending_moderation`;
- решение модерации фиксирует `moderated_by` и `moderated_at`.

### 5.4. При отклике

- роль пользователя должна быть `student`;
- студент не может откликнуться на свою собственную задачу;
- повторный активный отклик на одну задачу запрещен;
- дедлайн задачи не должен быть просрочен.

### 5.5. При выборе исполнителя

- выбор доступен только в `in_selection`;
- исполнитель выбирается только из активных откликов;
- если задача была `published`, перевод в `in_selection` выполняется до выбора.

### 5.6. При сдаче результата

- сдача доступна только выбранному исполнителю;
- задача должна быть в `in_progress` или `revision_requested`;
- должен быть указан `content_url` или `content_text`.

### 5.7. При приемке

- приемка и запрос доработки доступны только автору задачи или администратору;
- комментарий review обязателен при `revision_requested`;
- при `accepted` должен быть создан review и points transaction.
