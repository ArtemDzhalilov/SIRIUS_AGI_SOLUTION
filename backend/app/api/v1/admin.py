from datetime import datetime, timezone

from sqlalchemy.orm import Session
from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import require_roles
from app.db.models.entities import AuditLog, ModerationCase, Task, TaskStatus, User
from app.db.session import get_db
from app.schemas.admin import AdminOverviewResponse
from app.schemas.audit import AuditLogResponse
from app.schemas.auth import DemoUser
from app.schemas.moderation import ModerationCaseResponse, ModerationCaseUpdate, ModerationDecision
from app.schemas.task import TaskResponse
from app.schemas.user import UserResponse, UserRoleUpdate
from app.services.audit import log_action
from app.services.serializers import task_to_response


router = APIRouter()


@router.get("/overview", response_model=AdminOverviewResponse)
def read_admin_overview(
    current_user: DemoUser = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> AdminOverviewResponse:
    return AdminOverviewResponse(
        current_user=current_user,
        moderation_queue=db.query(Task).filter(Task.status == TaskStatus.PENDING_MODERATION.value).count(),
        open_cases=db.query(ModerationCase).filter(ModerationCase.status == "open").count(),
        total_users=db.query(User).count(),
    )


@router.get("/tasks/moderation-queue", response_model=list[TaskResponse])
def read_moderation_queue(
    _: DemoUser = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> list[TaskResponse]:
    tasks = (
        db.query(Task)
        .filter(Task.status == TaskStatus.PENDING_MODERATION.value)
        .order_by(Task.created_at.asc())
        .all()
    )
    return [task_to_response(task) for task in tasks]


@router.post("/tasks/{task_id}/approve", response_model=TaskResponse)
def approve_task(
    task_id: str,
    current_user: DemoUser = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> TaskResponse:
    task = db.query(Task).filter(Task.id == task_id).first()
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    if task.status != TaskStatus.PENDING_MODERATION.value:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only pending tasks can be approved")
    task.status = TaskStatus.PUBLISHED.value
    task.moderated_by = current_user.id
    task.moderated_at = datetime.now(timezone.utc)
    task.rejection_reason = None
    log_action(db, actor_id=current_user.id, entity_type="task", entity_id=task.id, action="task_approved")
    db.commit()
    db.refresh(task)
    return task_to_response(task)


@router.post("/tasks/{task_id}/reject", response_model=TaskResponse)
def reject_task(
    task_id: str,
    payload: ModerationDecision,
    current_user: DemoUser = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> TaskResponse:
    task = db.query(Task).filter(Task.id == task_id).first()
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    if task.status != TaskStatus.PENDING_MODERATION.value:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only pending tasks can be rejected")
    task.status = TaskStatus.REJECTED.value
    task.moderated_by = current_user.id
    task.moderated_at = datetime.now(timezone.utc)
    task.rejection_reason = payload.reason
    log_action(db, actor_id=current_user.id, entity_type="task", entity_id=task.id, action="task_rejected", payload={"reason": payload.reason})
    db.commit()
    db.refresh(task)
    return task_to_response(task)


@router.get("/users", response_model=list[UserResponse])
def read_users(
    _: DemoUser = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> list[UserResponse]:
    return [UserResponse.model_validate(user) for user in db.query(User).order_by(User.created_at.asc()).all()]


@router.patch("/users/{user_id}/role", response_model=UserResponse)
def update_user_role(
    user_id: str,
    payload: UserRoleUpdate,
    current_user: DemoUser = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> UserResponse:
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    user.role = payload.role
    log_action(
        db,
        actor_id=current_user.id,
        entity_type="user",
        entity_id=user.id,
        action="role_updated",
        payload={"role": payload.role},
    )
    db.commit()
    db.refresh(user)
    return UserResponse.model_validate(user)


@router.get("/moderation-cases", response_model=list[ModerationCaseResponse])
def read_moderation_cases(
    _: DemoUser = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> list[ModerationCaseResponse]:
    return [
        ModerationCaseResponse.model_validate(item)
        for item in db.query(ModerationCase).order_by(ModerationCase.created_at.desc()).all()
    ]


@router.patch("/moderation-cases/{case_id}", response_model=ModerationCaseResponse)
def update_moderation_case(
    case_id: str,
    payload: ModerationCaseUpdate,
    current_user: DemoUser = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> ModerationCaseResponse:
    case = db.query(ModerationCase).filter(ModerationCase.id == case_id).first()
    if case is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Moderation case not found")
    case.status = payload.status
    if payload.resolution is not None:
        case.resolution = payload.resolution
    if payload.assigned_admin_id is not None:
        case.assigned_admin_id = payload.assigned_admin_id
    log_action(
        db,
        actor_id=current_user.id,
        entity_type="moderation_case",
        entity_id=case.id,
        action="moderation_case_updated",
        payload=payload.model_dump(exclude_unset=True),
    )
    db.commit()
    db.refresh(case)
    return ModerationCaseResponse.model_validate(case)


@router.get("/audit-log", response_model=list[AuditLogResponse])
def read_audit_log(
    _: DemoUser = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> list[AuditLogResponse]:
    records = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(200).all()
    return [AuditLogResponse.model_validate(record) for record in records]
