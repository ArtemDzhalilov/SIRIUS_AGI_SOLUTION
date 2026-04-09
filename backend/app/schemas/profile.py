from datetime import datetime

from app.schemas.base import APIModel


class ProfileUpdate(APIModel):
    bio: str | None = None
    skills: list[str] | None = None
    resume_url: str | None = None


class AchievementSummary(APIModel):
    code: str
    title: str
    description: str
    threshold_type: str
    threshold_value: int
    awarded_at: datetime | None = None


class ProfileResponse(APIModel):
    user_id: str
    full_name: str
    email: str
    role: str
    bio: str
    skills: list[str]
    resume_url: str | None = None
    points_total: int
    rating_score: float
    tasks_completed: int = 0
    on_time_ratio: float = 0.0
    positive_reviews_count: int = 0
    achievements: list[str] = []
    achievement_details: list[AchievementSummary] = []
