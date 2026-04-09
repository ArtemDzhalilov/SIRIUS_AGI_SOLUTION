from datetime import datetime

from pydantic import Field

from app.schemas.base import APIModel


class ApplicationCreate(APIModel):
    cover_letter: str = Field(min_length=10)


class ApplicationResponse(APIModel):
    id: str
    task_id: str
    student_id: str
    student_name: str
    student_skills: list[str]
    recommendation_score: float
    cover_letter: str
    status: str
    created_at: datetime
    updated_at: datetime
