import { TASK_STATUS_FLOW } from "../config/taskStatus";
import { titleCaseStatus } from "../lib/format";

const STATUS_TO_STAGE = {
  draft: "draft",
  pending_moderation: "pending_moderation",
  published: "published",
  in_selection: "in_selection",
  in_progress: "in_progress",
  submitted: "submitted",
  revision_requested: "submitted",
  accepted: "completed",
  completed: "completed",
  cancelled: "completed",
  rejected: "completed",
};

export function TaskStatusTimeline({ status }) {
  const activeStage = STATUS_TO_STAGE[status] ?? "draft";
  const activeIndex = TASK_STATUS_FLOW.findIndex((item) => item.id === activeStage);

  return (
    <div className="status-timeline">
      <div className="status-timeline-head">
        <span className={`status-pill status-${status}`}>{titleCaseStatus(status)}</span>
      </div>
      <div className="status-timeline-track" aria-label="Task progress">
        {TASK_STATUS_FLOW.map((step, index) => {
          const state =
            index < activeIndex ? "done" : index === activeIndex ? "active" : "idle";
          return (
            <div className={`timeline-step timeline-step-${state}`} key={step.id}>
              <span className="timeline-dot" />
              <small>{step.label}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}
