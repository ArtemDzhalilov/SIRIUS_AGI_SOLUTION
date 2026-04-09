export const TASK_STATUS_OPTIONS = [
  "draft",
  "pending_moderation",
  "published",
  "in_selection",
  "in_progress",
  "submitted",
  "revision_requested",
  "accepted",
  "completed",
  "cancelled",
  "rejected",
];

export const TASK_STATUS_LABELS = {
  draft: "Черновик",
  pending_moderation: "На модерации",
  published: "Опубликована",
  in_selection: "Идет отбор",
  in_progress: "В работе",
  submitted: "На проверке",
  revision_requested: "Нужна доработка",
  accepted: "Принята",
  completed: "Завершена",
  cancelled: "Отменена",
  rejected: "Отклонена",
};

export const TASK_STATUS_PROGRESS = {
  draft: 10,
  pending_moderation: 28,
  published: 42,
  in_selection: 56,
  in_progress: 74,
  submitted: 88,
  revision_requested: 82,
  accepted: 100,
  completed: 100,
  cancelled: 100,
  rejected: 100,
};

export const TASK_STATUS_FLOW = [
  { id: "draft", label: "Черновик" },
  { id: "pending_moderation", label: "Модерация" },
  { id: "published", label: "Публикация" },
  { id: "in_selection", label: "Отбор" },
  { id: "in_progress", label: "Исполнение" },
  { id: "submitted", label: "Проверка" },
  { id: "completed", label: "Завершение" },
];
