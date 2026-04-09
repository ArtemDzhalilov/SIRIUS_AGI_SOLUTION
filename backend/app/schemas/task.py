from datetime import datetime, timedelta, timezone
from uuid import uuid4

from pydantic import Field, field_validator

from app.schemas.base import APIModel


class TaskCreate(APIModel):
    title: str = Field(min_length=10, max_length=120)
    description: str = Field(min_length=30)
    category: str
    required_skills: list[str] = Field(default_factory=list, max_length=10)
    acceptance_criteria: str = Field(min_length=10)
    points_reward: int = Field(ge=10, le=500)
    deadline_at: datetime

    @field_validator("deadline_at")
    @classmethod
    def validate_deadline(cls, value: datetime) -> datetime:
        now = datetime.now(timezone.utc)
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        if value < now + timedelta(hours=24):
            raise ValueError("deadline_at must be at least 24 hours in the future")
        return value


class TaskResponse(APIModel):
    id: str = Field(default_factory=lambda: str(uuid4()))
    title: str
    description: str
    category: str
    required_skills: list[str]
    acceptance_criteria: str
    points_reward: int
    deadline_at: datetime
    status: str
    created_by: str
    selected_executor_id: str | None = None
    rejection_reason: str | None = None
    cancel_reason: str | None = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(APIModel):
    items: list[TaskResponse]
    total: int


class TaskUpdate(APIModel):
    title: str | None = Field(default=None, min_length=10, max_length=120)
    description: str | None = Field(default=None, min_length=30)
    category: str | None = None
    required_skills: list[str] | None = None
    acceptance_criteria: str | None = Field(default=None, min_length=10)
    points_reward: int | None = Field(default=None, ge=10, le=500)
    deadline_at: datetime | None = None

    @field_validator("deadline_at")
    @classmethod
    def validate_optional_deadline(cls, value: datetime | None) -> datetime | None:
        if value is None:
            return value
        now = datetime.now(timezone.utc)
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        if value < now + timedelta(hours=24):
            raise ValueError("deadline_at must be at least 24 hours in the future")
        return value


class TaskDetailResponse(TaskResponse):
    applications_count: int = 0
    messages_count: int = 0
    latest_submission_id: str | None = None
    viewer_application_id: str | None = None
    viewer_application_status: str | None = None
