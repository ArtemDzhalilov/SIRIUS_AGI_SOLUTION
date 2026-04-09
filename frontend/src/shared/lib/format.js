import { TASK_STATUS_LABELS, TASK_STATUS_PROGRESS } from "../config/taskStatus";

export function formatDate(value) {
  if (!value) {
    return "-";
  }
  const date = new Date(value);
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function titleCaseStatus(status) {
  return TASK_STATUS_LABELS[status] ?? String(status ?? "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function isTerminalStatus(status) {
  return ["completed", "cancelled", "rejected"].includes(status);
}

export function formatPercent(value) {
  const safeValue = Number(value ?? 0);
  return `${Math.round(safeValue * 100)}%`;
}

export function formatRating(value) {
  return Number(value ?? 0).toFixed(1);
}

export function getTaskStatusProgress(status) {
  return TASK_STATUS_PROGRESS[status] ?? 0;
}
