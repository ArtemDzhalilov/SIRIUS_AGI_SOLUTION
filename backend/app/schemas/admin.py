from datetime import datetime

from app.schemas.auth import DemoUser
from app.schemas.base import APIModel


class AdminOverviewResponse(APIModel):
    current_user: DemoUser
    moderation_queue: int
    open_cases: int
    total_users: int


class PointsTransactionResponse(APIModel):
    id: str
    student_id: str
    task_id: str | None
    review_id: str | None
    type: str
    delta: int
    reason: str
    created_by: str
    created_at: datetime
