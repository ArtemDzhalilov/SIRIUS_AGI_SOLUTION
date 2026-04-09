from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.models.entities import (
    Achievement,
    AchievementThresholdType,
    PointsTransaction,
    Review,
    StudentProfile,
    Task,
    TaskStatus,
    UserAchievement,
)


def recalculate_student_profile(db: Session, student_id: str) -> StudentProfile | None:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == student_id).first()
    if profile is None:
        return None

    points_total = db.query(func.coalesce(func.sum(PointsTransaction.delta), 0)).filter(PointsTransaction.student_id == student_id).scalar() or 0
    positive_reviews_count = db.query(func.count(Review.id)).filter(Review.student_id == student_id, Review.is_positive.is_(True)).scalar() or 0
    tasks_completed = db.query(func.count(Task.id)).filter(Task.selected_executor_id == student_id, Task.status == TaskStatus.COMPLETED.value).scalar() or 0
    on_time_completed = db.query(func.count(Task.id)).filter(
        Task.selected_executor_id == student_id,
        Task.status == TaskStatus.COMPLETED.value,
        Task.updated_at <= Task.deadline_at,
    ).scalar() or 0
    on_time_ratio = on_time_completed / tasks_completed if tasks_completed else 0.0
    rating_score = points_total * 0.6 + tasks_completed * 5 + positive_reviews_count * 8 + on_time_ratio * 20

    profile.points_total = int(points_total)
    profile.positive_reviews_count = int(positive_reviews_count)
    profile.tasks_completed = int(tasks_completed)
    profile.on_time_ratio = round(on_time_ratio, 2)
    profile.rating_score = round(rating_score, 2)
    db.flush()
    award_achievements(db, student_id, profile)
    return profile


def award_achievements(db: Session, student_id: str, profile: StudentProfile) -> None:
    achievements = db.query(Achievement).all()
    owned_ids = {
        row.achievement_id
        for row in db.query(UserAchievement).filter(UserAchievement.user_id == student_id).all()
    }
    for achievement in achievements:
        if achievement.id in owned_ids:
            continue
        if achievement.threshold_type == AchievementThresholdType.POINTS.value and profile.points_total >= achievement.threshold_value:
            db.add(UserAchievement(user_id=student_id, achievement_id=achievement.id))
        elif achievement.threshold_type == AchievementThresholdType.TASKS_COMPLETED.value and profile.tasks_completed >= achievement.threshold_value:
            db.add(UserAchievement(user_id=student_id, achievement_id=achievement.id))
        elif achievement.threshold_type == AchievementThresholdType.RATING_SCORE.value and float(profile.rating_score) >= achievement.threshold_value:
            db.add(UserAchievement(user_id=student_id, achievement_id=achievement.id))
