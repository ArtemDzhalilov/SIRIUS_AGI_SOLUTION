from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.models.entities import Application, StudentProfile, Task, User, UserAchievement
from app.schemas.application import ApplicationResponse
from app.schemas.recommendation import RecommendedStudentResponse, RecommendedTaskResponse


def _skill_match(required_skills: list[str], actual_skills: list[str]) -> float:
    if not required_skills:
        return 1.0
    overlap = len(set(required_skills) & set(actual_skills))
    return overlap / max(len(required_skills), 1)


def _normalized_rating(profile: StudentProfile | None) -> float:
    if profile is None:
        return 0.0
    return min(float(profile.rating_score) / 100.0, 1.0)


def build_task_recommendations(db: Session, student_id: str, tasks: list[Task]) -> list[RecommendedTaskResponse]:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == student_id).first()
    actual_skills = profile.skills if profile else []
    reliability = float(profile.on_time_ratio) if profile else 0.0
    normalized_rating = _normalized_rating(profile)
    recommendations: list[RecommendedTaskResponse] = []
    for task in tasks:
        skill_match = _skill_match(task.required_skills or [], actual_skills)
        score = skill_match * 0.7 + normalized_rating * 0.2 + reliability * 0.1
        recommendations.append(
            RecommendedTaskResponse(
                task_id=task.id,
                title=task.title,
                status=task.status,
                category=task.category,
                points_reward=task.points_reward,
                deadline_at=task.deadline_at,
                recommendation_score=round(score, 4),
                skill_match=round(skill_match, 4),
                normalized_rating=round(normalized_rating, 4),
                completion_reliability=round(reliability, 4),
                match_reason=(
                    f"Навыки совпадают на {skill_match:.0%}, "
                    f"рейтинг даёт {normalized_rating:.0%}, "
                    f"надёжность {reliability:.0%}."
                ),
            )
        )
    recommendations.sort(key=lambda item: item.recommendation_score, reverse=True)
    return recommendations


def build_student_recommendations(db: Session, task: Task) -> list[RecommendedStudentResponse]:
    students = (
        db.query(User, StudentProfile)
        .join(StudentProfile, StudentProfile.user_id == User.id)
        .filter(User.role == "student")
        .all()
    )
    recommendations: list[RecommendedStudentResponse] = []
    for user, profile in students:
        skill_match = _skill_match(task.required_skills or [], profile.skills or [])
        normalized_rating = _normalized_rating(profile)
        reliability = float(profile.on_time_ratio)
        achievements_count = (
            db.query(func.count(UserAchievement.id))
            .filter(UserAchievement.user_id == user.id)
            .scalar()
            or 0
        )
        score = skill_match * 0.7 + normalized_rating * 0.2 + reliability * 0.1
        recommendations.append(
            RecommendedStudentResponse(
                student_id=user.id,
                full_name=user.full_name,
                recommendation_score=round(score, 4),
                skill_match=round(skill_match, 4),
                normalized_rating=round(normalized_rating, 4),
                completion_reliability=round(reliability, 4),
                skills=profile.skills or [],
                achievements_count=int(achievements_count),
                match_reason=(
                    f"{skill_match:.0%} match по навыкам, "
                    f"рейтинг {normalized_rating:.0%}, "
                    f"надёжность {reliability:.0%}."
                ),
            )
        )
    recommendations.sort(key=lambda item: item.recommendation_score, reverse=True)
    return recommendations


def application_to_response(db: Session, application: Application) -> ApplicationResponse:
    user = db.query(User).filter(User.id == application.student_id).first()
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == application.student_id).first()
    task = db.query(Task).filter(Task.id == application.task_id).first()
    skill_match = _skill_match(task.required_skills if task else [], profile.skills if profile else [])
    score = skill_match * 0.7 + _normalized_rating(profile) * 0.2 + (float(profile.on_time_ratio) if profile else 0) * 0.1
    return ApplicationResponse(
        id=application.id,
        task_id=application.task_id,
        student_id=application.student_id,
        student_name=user.full_name if user else application.student_id,
        student_skills=profile.skills if profile else [],
        recommendation_score=round(score, 4),
        cover_letter=application.cover_letter,
        status=application.status,
        created_at=application.created_at,
        updated_at=application.updated_at,
    )
