from datetime import datetime, timezone

from sqlalchemy import or_
from sqlalchemy.orm import Session
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.deps import get_current_user, require_roles
from app.db.models.entities import (
    Application,
    ApplicationStatus,
    Message,
    ModerationCase,
    PointsTransaction,
    PointsTransactionType,
    Review,
    StudentProfile,
    Submission,
    Task,
    TaskStatus,
    User,
)
from app.db.session import get_db
from app.schemas.application import ApplicationCreate, ApplicationResponse
from app.schemas.auth import DemoUser
from app.schemas.common import MessageCreate, MessageResponse
from app.schemas.moderation import ModerationCaseCreate, ModerationCaseResponse, ModerationDecision
from app.schemas.recommendation import RecommendedStudentResponse
from app.schemas.submission import ReviewDecision, SubmissionCreate, SubmissionResponse
from app.schemas.task import TaskCreate, TaskDetailResponse, TaskListResponse, TaskResponse, TaskUpdate
from app.services.audit import log_action
from app.services.profile_metrics import recalculate_student_profile
from app.services.recommendations import application_to_response, build_student_recommendations
from app.services.serializers import task_to_detail_response, task_to_response


router = APIRouter()

TERMINAL_STATUSES = {
    TaskStatus.COMPLETED.value,
    TaskStatus.CANCELLED.value,
    TaskStatus.REJECTED.value,
}


def normalize_dt(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def get_task_or_404(db: Session, task_id: str) -> Task:
    task = db.query(Task).filter(Task.id == task_id).first()
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return task


def ensure_task_owner_or_admin(task: Task, current_user: DemoUser) -> None:
    if current_user.role != "admin" and task.created_by != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only task owner or admin can perform this action")


def ensure_task_participant_or_admin(db: Session, task: Task, current_user: DemoUser) -> None:
    is_participant = current_user.id in {task.created_by, task.selected_executor_id}
    if current_user.role == "admin":
        return
    if current_user.role == "student":
        has_application = db.query(Application).filter(Application.task_id == task.id, Application.student_id == current_user.id).first() is not None
        is_participant = is_participant or has_application
    if not is_participant:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User is not participant of this task")


def ensure_non_terminal(task: Task) -> None:
    if task.status in TERMINAL_STATUSES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Task is in terminal status")


@router.get("", response_model=TaskListResponse)
def list_tasks(
    _: DemoUser = Depends(get_current_user),
    db: Session = Depends(get_db),
    status_filter: str | None = Query(default=None, alias="status"),
    category: str | None = None,
    skill: str | None = None,
    search: str | None = None,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> TaskListResponse:
    query = db.query(Task)
    if status_filter:
        query = query.filter(Task.status == status_filter)
    if category:
        query = query.filter(Task.category == category)
    if search:
        query = query.filter(or_(Task.title.ilike(f"%{search}%"), Task.description.ilike(f"%{search}%")))
    items = query.order_by(Task.created_at.desc()).all()
    if skill:
        items = [item for item in items if skill in (item.required_skills or [])]
    total = len(items)
    items = items[offset : offset + limit]
    return TaskListResponse(items=[task_to_response(item) for item in items], total=total)


@router.post("", response_model=TaskResponse)
def create_task(
    payload: TaskCreate,
    current_user: DemoUser = Depends(require_roles("staff", "admin")),
    db: Session = Depends(get_db),
) -> TaskResponse:
    task = Task(
        **payload.model_dump(),
        status=TaskStatus.DRAFT.value,
        created_by=current_user.id,
    )
    db.add(task)
    log_action(db, actor_id=current_user.id, entity_type="task", entity_id=task.id, action="task_created", payload={"title": payload.title})
    db.commit()
    db.refresh(task)
    return task_to_response(task)


@router.get("/{task_id}", response_model=TaskDetailResponse)
def read_task(
    task_id: str,
    current_user: DemoUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TaskDetailResponse:
    task = get_task_or_404(db, task_id)
    return task_to_detail_response(db, task, current_user.id)


@router.patch("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    payload: TaskUpdate,
    current_user: DemoUser = Depends(require_roles("staff", "admin")),
    db: Session = Depends(get_db),
) -> TaskResponse:
    task = get_task_or_404(db, task_id)
    ensure_task_owner_or_admin(task, current_user)
    if task.status != TaskStatus.DRAFT.value and current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only draft tasks can be edited")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(task, field, value)
    log_action(db, actor_id=current_user.id, entity_type="task", entity_id=task.id, action="task_updated", payload=payload.model_dump(exclude_unset=True))
    db.commit()
    db.refresh(task)
    return task_to_response(task)


@router.post("/{task_id}/submit-for-moderation", response_model=TaskResponse)
def submit_task_for_moderation(
    task_id: str,
    current_user: DemoUser = Depends(require_roles("staff", "admin")),
    db: Session = Depends(get_db),
) -> TaskResponse:
    task = get_task_or_404(db, task_id)
    ensure_task_owner_or_admin(task, current_user)
    if task.status != TaskStatus.DRAFT.value:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only draft tasks can be submitted for moderation")
    task.status = TaskStatus.PENDING_MODERATION.value
    log_action(db, actor_id=current_user.id, entity_type="task", entity_id=task.id, action="task_submitted_for_moderation")
    db.commit()
    db.refresh(task)
    return task_to_response(task)


@router.post("/{task_id}/cancel", response_model=TaskResponse)
def cancel_task(
    task_id: str,
    payload: ModerationDecision,
    current_user: DemoUser = Depends(require_roles("staff", "admin")),
    db: Session = Depends(get_db),
) -> TaskResponse:
    task = get_task_or_404(db, task_id)
    ensure_task_owner_or_admin(task, current_user)
    allowed_statuses = {TaskStatus.PUBLISHED.value, TaskStatus.IN_SELECTION.value}
    if current_user.role == "admin":
        allowed_statuses |= {TaskStatus.IN_PROGRESS.value, TaskStatus.REVISION_REQUESTED.value}
    if task.status not in allowed_statuses:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Task cannot be cancelled from current status")
    task.status = TaskStatus.CANCELLED.value
    task.cancel_reason = payload.reason
    log_action(db, actor_id=current_user.id, entity_type="task", entity_id=task.id, action="task_cancelled", payload={"reason": payload.reason})
    db.commit()
    db.refresh(task)
    return task_to_response(task)


@router.post("/{task_id}/applications", response_model=ApplicationResponse)
def create_application(
    task_id: str,
    payload: ApplicationCreate,
    current_user: DemoUser = Depends(require_roles("student")),
    db: Session = Depends(get_db),
) -> ApplicationResponse:
    task = get_task_or_404(db, task_id)
    if task.created_by == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Student cannot apply to own task")
    if task.status not in {TaskStatus.PUBLISHED.value, TaskStatus.IN_SELECTION.value}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Applications are closed for this task")
    if normalize_dt(task.deadline_at) <= datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Task deadline already passed")
    existing = db.query(Application).filter(Application.task_id == task.id, Application.student_id == current_user.id).first()
    if existing and existing.status != ApplicationStatus.WITHDRAWN.value:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Application already exists")
    if existing:
        existing.cover_letter = payload.cover_letter
        existing.status = ApplicationStatus.PENDING.value
        application = existing
    else:
        application = Application(task_id=task.id, student_id=current_user.id, cover_letter=payload.cover_letter)
        db.add(application)
    if task.status == TaskStatus.PUBLISHED.value:
        task.status = TaskStatus.IN_SELECTION.value
    log_action(db, actor_id=current_user.id, entity_type="application", entity_id=application.id, action="application_created", payload={"task_id": task.id})
    db.commit()
    db.refresh(application)
    return application_to_response(db, application)


@router.get("/{task_id}/applications", response_model=list[ApplicationResponse])
def list_applications(
    task_id: str,
    current_user: DemoUser = Depends(require_roles("staff", "admin")),
    db: Session = Depends(get_db),
) -> list[ApplicationResponse]:
    task = get_task_or_404(db, task_id)
    ensure_task_owner_or_admin(task, current_user)
    applications = db.query(Application).filter(Application.task_id == task.id).order_by(Application.created_at.asc()).all()
    return [application_to_response(db, item) for item in applications]


@router.delete("/applications/{application_id}", response_model=ApplicationResponse)
def withdraw_application(
    application_id: str,
    current_user: DemoUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationResponse:
    application = db.query(Application).filter(Application.id == application_id).first()
    if application is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    if current_user.role != "admin" and application.student_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only application owner or admin can withdraw")
    if application.status == ApplicationStatus.SELECTED.value:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Selected application cannot be withdrawn")
    application.status = ApplicationStatus.WITHDRAWN.value
    log_action(db, actor_id=current_user.id, entity_type="application", entity_id=application.id, action="application_withdrawn")
    db.commit()
    db.refresh(application)
    return application_to_response(db, application)


@router.post("/applications/{application_id}/select", response_model=TaskResponse)
def select_application(
    application_id: str,
    current_user: DemoUser = Depends(require_roles("staff", "admin")),
    db: Session = Depends(get_db),
) -> TaskResponse:
    application = db.query(Application).filter(Application.id == application_id).first()
    if application is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    task = get_task_or_404(db, application.task_id)
    ensure_task_owner_or_admin(task, current_user)
    if task.status not in {TaskStatus.PUBLISHED.value, TaskStatus.IN_SELECTION.value}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Executor selection is not allowed for this task status")
    task.status = TaskStatus.IN_PROGRESS.value
    task.selected_executor_id = application.student_id
    applications = db.query(Application).filter(Application.task_id == task.id).all()
    for item in applications:
        item.status = ApplicationStatus.SELECTED.value if item.id == application.id else ApplicationStatus.REJECTED.value
    log_action(db, actor_id=current_user.id, entity_type="task", entity_id=task.id, action="executor_selected", payload={"application_id": application.id, "student_id": application.student_id})
    db.commit()
    db.refresh(task)
    return task_to_response(task)


@router.post("/applications/{application_id}/reject", response_model=ApplicationResponse)
def reject_application(
    application_id: str,
    current_user: DemoUser = Depends(require_roles("staff", "admin")),
    db: Session = Depends(get_db),
) -> ApplicationResponse:
    application = db.query(Application).filter(Application.id == application_id).first()
    if application is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    task = get_task_or_404(db, application.task_id)
    ensure_task_owner_or_admin(task, current_user)
    application.status = ApplicationStatus.REJECTED.value
    log_action(db, actor_id=current_user.id, entity_type="application", entity_id=application.id, action="application_rejected")
    db.commit()
    db.refresh(application)
    return application_to_response(db, application)


@router.get("/{task_id}/messages", response_model=list[MessageResponse])
def list_messages(
    task_id: str,
    current_user: DemoUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MessageResponse]:
    task = get_task_or_404(db, task_id)
    ensure_task_participant_or_admin(db, task, current_user)
    messages = db.query(Message).filter(Message.task_id == task.id).order_by(Message.created_at.asc()).all()
    author_map = {user.id: user.full_name for user in db.query(User).all()}
    return [
        MessageResponse(
            id=item.id,
            task_id=item.task_id,
            author_id=item.author_id,
            author_name=author_map.get(item.author_id, item.author_id),
            body=item.body,
            created_at=item.created_at,
        )
        for item in messages
    ]


@router.post("/{task_id}/messages", response_model=MessageResponse)
def create_message(
    task_id: str,
    payload: MessageCreate,
    current_user: DemoUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    task = get_task_or_404(db, task_id)
    ensure_task_participant_or_admin(db, task, current_user)
    message = Message(task_id=task.id, author_id=current_user.id, body=payload.body)
    db.add(message)
    log_action(db, actor_id=current_user.id, entity_type="message", entity_id=message.id, action="message_created", payload={"task_id": task.id})
    db.commit()
    db.refresh(message)
    return MessageResponse(
        id=message.id,
        task_id=message.task_id,
        author_id=message.author_id,
        author_name=current_user.full_name,
        body=message.body,
        created_at=message.created_at,
    )


@router.post("/{task_id}/submissions", response_model=SubmissionResponse)
def create_submission(
    task_id: str,
    payload: SubmissionCreate,
    current_user: DemoUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SubmissionResponse:
    task = get_task_or_404(db, task_id)
    if current_user.role != "admin" and task.selected_executor_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only selected performer can submit")
    if task.status not in {TaskStatus.IN_PROGRESS.value, TaskStatus.REVISION_REQUESTED.value}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Task cannot be submitted from current status")
    previous = db.query(Submission).filter(Submission.task_id == task.id).order_by(Submission.revision_round.desc()).first()
    revision_round = (previous.revision_round + 1) if previous else 1
    submission = Submission(task_id=task.id, student_id=task.selected_executor_id or current_user.id, revision_round=revision_round, **payload.model_dump())
    task.status = TaskStatus.SUBMITTED.value
    db.add(submission)
    log_action(db, actor_id=current_user.id, entity_type="submission", entity_id=submission.id, action="submission_created", payload={"task_id": task.id, "revision_round": revision_round})
    db.commit()
    db.refresh(submission)
    return SubmissionResponse.model_validate(submission)


@router.post("/submissions/{submission_id}/request-revision", response_model=TaskResponse)
def request_revision(
    submission_id: str,
    payload: ReviewDecision,
    current_user: DemoUser = Depends(require_roles("staff", "admin")),
    db: Session = Depends(get_db),
) -> TaskResponse:
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if submission is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found")
    task = get_task_or_404(db, submission.task_id)
    ensure_task_owner_or_admin(task, current_user)
    if task.status != TaskStatus.SUBMITTED.value:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Revision can only be requested from submitted status")
    task.status = TaskStatus.REVISION_REQUESTED.value
    db.add(Message(task_id=task.id, author_id=current_user.id, body=f"Revision requested: {payload.comment}"))
    log_action(db, actor_id=current_user.id, entity_type="task", entity_id=task.id, action="revision_requested", payload=payload.model_dump())
    db.commit()
    db.refresh(task)
    return task_to_response(task)


@router.post("/submissions/{submission_id}/accept", response_model=TaskResponse)
def accept_submission(
    submission_id: str,
    payload: ReviewDecision,
    current_user: DemoUser = Depends(require_roles("staff", "admin")),
    db: Session = Depends(get_db),
) -> TaskResponse:
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if submission is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found")
    task = get_task_or_404(db, submission.task_id)
    ensure_task_owner_or_admin(task, current_user)
    if task.status != TaskStatus.SUBMITTED.value:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Submission can only be accepted from submitted status")
    existing_tx = db.query(PointsTransaction).filter(PointsTransaction.task_id == task.id).first()
    if existing_tx is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Points already granted for this task")

    review = Review(
        task_id=task.id,
        reviewer_id=current_user.id,
        student_id=submission.student_id,
        score=payload.score,
        comment=payload.comment,
        is_positive=payload.score >= 4,
    )
    db.add(review)
    db.flush()
    transaction = PointsTransaction(
        student_id=submission.student_id,
        task_id=task.id,
        review_id=review.id,
        type=PointsTransactionType.TASK_REWARD.value,
        delta=task.points_reward,
        reason=f"Reward for accepted task {task.title}",
        created_by=current_user.id,
    )
    db.add(transaction)
    task.status = TaskStatus.COMPLETED.value
    db.add(Message(task_id=task.id, author_id=current_user.id, body=f"Submission accepted: {payload.comment}"))
    db.flush()
    recalculate_student_profile(db, submission.student_id)
    log_action(db, actor_id=current_user.id, entity_type="task", entity_id=task.id, action="submission_accepted", payload={"submission_id": submission.id, "score": payload.score})
    db.commit()
    db.refresh(task)
    return task_to_response(task)


@router.post("/{task_id}/moderation-cases", response_model=ModerationCaseResponse)
def create_moderation_case_for_task(
    task_id: str,
    payload: ModerationCaseCreate,
    current_user: DemoUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ModerationCaseResponse:
    task = get_task_or_404(db, task_id)
    ensure_task_participant_or_admin(db, task, current_user)
    case = ModerationCase(task_id=task.id, opened_by=current_user.id, type=payload.type, description=payload.description)
    db.add(case)
    log_action(db, actor_id=current_user.id, entity_type="moderation_case", entity_id=case.id, action="moderation_case_created", payload={"task_id": task.id, "type": payload.type})
    db.commit()
    db.refresh(case)
    return ModerationCaseResponse.model_validate(case)


@router.get("/{task_id}/recommendations/students", response_model=list[RecommendedStudentResponse])
def read_student_recommendations_for_task(
    task_id: str,
    current_user: DemoUser = Depends(require_roles("staff", "admin")),
    db: Session = Depends(get_db),
) -> list[RecommendedStudentResponse]:
    task = get_task_or_404(db, task_id)
    ensure_task_owner_or_admin(task, current_user)
    return build_student_recommendations(db, task)
