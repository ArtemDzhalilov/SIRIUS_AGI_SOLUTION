from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.models.entities import Achievement, Application, Message, StudentProfile, Submission, Task, User, UserAchievement
from app.schemas.profile import AchievementSummary, ProfileResponse
from app.schemas.task import TaskDetailResponse, TaskResponse


def task_to_response(task: Task) -> TaskResponse:
    return TaskResponse.model_validate(task)


def task_to_detail_response(db: Session, task: Task, viewer_id: str | None = None) -> TaskDetailResponse:
    applications_count = db.query(func.count(Application.id)).filter(Application.task_id == task.id).scalar() or 0
    messages_count = db.query(func.count(Message.id)).filter(Message.task_id == task.id).scalar() or 0
    latest_submission = (
        db.query(Submission)
        .filter(Submission.task_id == task.id)
        .order_by(Submission.created_at.desc())
        .first()
    )
    viewer_application = None
    if viewer_id:
        viewer_application = (
            db.query(Application)
            .filter(Application.task_id == task.id, Application.student_id == viewer_id)
            .first()
        )
    return TaskDetailResponse(
        **TaskResponse.model_validate(task).model_dump(),
        applications_count=applications_count,
        messages_count=messages_count,
        latest_submission_id=latest_submission.id if latest_submission else None,
        viewer_application_id=viewer_application.id if viewer_application else None,
        viewer_application_status=viewer_application.status if viewer_application else None,
    )


def profile_to_response(db: Session, user: User) -> ProfileResponse:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    achievement_rows = (
        db.query(Achievement, UserAchievement.awarded_at)
        .join(UserAchievement, UserAchievement.achievement_id == Achievement.id)
        .filter(UserAchievement.user_id == user.id)
        .order_by(UserAchievement.awarded_at.desc())
        .all()
    )
    achievement_details = [
        AchievementSummary(
            code=achievement.code,
            title=achievement.title,
            description=achievement.description,
            threshold_type=achievement.threshold_type,
            threshold_value=achievement.threshold_value,
            awarded_at=awarded_at,
        )
        for achievement, awarded_at in achievement_rows
    ]
    return ProfileResponse(
        user_id=user.id,
        full_name=user.full_name,
        email=user.email,
        role=user.role,
        bio=profile.bio if profile else "",
        skills=profile.skills if profile else [],
        resume_url=profile.resume_url if profile else None,
        points_total=profile.points_total if profile else 0,
        rating_score=float(profile.rating_score) if profile else 0.0,
        tasks_completed=profile.tasks_completed if profile else 0,
        on_time_ratio=float(profile.on_time_ratio) if profile else 0.0,
        positive_reviews_count=profile.positive_reviews_count if profile else 0,
        achievements=[item.title for item in achievement_details],
        achievement_details=achievement_details,
    )
