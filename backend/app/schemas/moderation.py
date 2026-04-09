from datetime import datetime

from pydantic import Field

from app.schemas.base import APIModel


class ModerationDecision(APIModel):
    reason: str = Field(min_length=3)


class ModerationCaseCreate(APIModel):
    task_id: str | None = None
    type: str
    description: str = Field(min_length=10)


class ModerationCaseUpdate(APIModel):
    status: str
    resolution: str | None = None
    assigned_admin_id: str | None = None


class ModerationCaseResponse(APIModel):
    id: str
    task_id: str | None
    opened_by: str
    assigned_admin_id: str | None
    type: str
    status: str
    description: str
    resolution: str | None
    created_at: datetime
    updated_at: datetime
