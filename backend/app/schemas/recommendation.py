from datetime import datetime

from app.schemas.base import APIModel


class RecommendedTaskResponse(APIModel):
    task_id: str
    title: str
    status: str
    category: str
    points_reward: int
    deadline_at: datetime
    recommendation_score: float
    skill_match: float
    normalized_rating: float
    completion_reliability: float
    match_reason: str


class RecommendedStudentResponse(APIModel):
    student_id: str
    full_name: str
    recommendation_score: float
    skill_match: float
    normalized_rating: float
    completion_reliability: float
    skills: list[str] = []
    achievements_count: int = 0
    match_reason: str
