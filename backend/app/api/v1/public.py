from sqlalchemy.orm import Session
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.deps import get_current_user
from app.db.models.entities import ModerationCase, ModerationCaseStatus, StudentProfile, Task, TaskStatus, User
from app.db.session import get_db
from app.schemas.auth import DemoUser
from app.schemas.moderation import ModerationCaseCreate, ModerationCaseResponse
from app.schemas.profile import ProfileResponse
from app.schemas.recommendation import RecommendedTaskResponse
from app.services.audit import log_action
from app.services.recommendations import build_task_recommendations
from app.services.serializers import profile_to_response


router = APIRouter()


@router.get("/students/{student_id}", response_model=ProfileResponse)
def read_student_profile(
    student_id: str,
    _: DemoUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileResponse:
    user = db.query(User).filter(User.id == student_id, User.role == "student").first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    return profile_to_response(db, user)


@router.get("/leaderboard", response_model=list[ProfileResponse])
def read_leaderboard(
    _: DemoUser = Depends(get_current_user),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> list[ProfileResponse]:
    students = (
        db.query(User, StudentProfile)
        .join(StudentProfile, StudentProfile.user_id == User.id)
        .filter(User.role == "student")
        .order_by(StudentProfile.rating_score.desc(), StudentProfile.points_total.desc())
        .limit(limit)
        .all()
    )
    return [profile_to_response(db, user) for user, _ in students]


@router.get("/recommendations/tasks", response_model=list[RecommendedTaskResponse])
def read_task_recommendations(
    current_user: DemoUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RecommendedTaskResponse]:
    if current_user.role != "student":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only students have task recommendations")
    tasks = db.query(Task).filter(Task.status.in_([TaskStatus.PUBLISHED.value, TaskStatus.IN_SELECTION.value])).all()
    return build_task_recommendations(db, current_user.id, tasks)


@router.post("/moderation-cases", response_model=ModerationCaseResponse)
def create_moderation_case(
    payload: ModerationCaseCreate,
    current_user: DemoUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ModerationCaseResponse:
    if payload.task_id is not None:
        task = db.query(Task).filter(Task.id == payload.task_id).first()
        if task is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    case = ModerationCase(
        task_id=payload.task_id,
        opened_by=current_user.id,
        assigned_admin_id=None,
        type=payload.type,
        status=ModerationCaseStatus.OPEN.value,
        description=payload.description,
    )
    db.add(case)
    log_action(db, actor_id=current_user.id, entity_type="moderation_case", entity_id=case.id, action="moderation_case_created", payload=payload.model_dump())
    db.commit()
    db.refresh(case)
    return ModerationCaseResponse.model_validate(case)
