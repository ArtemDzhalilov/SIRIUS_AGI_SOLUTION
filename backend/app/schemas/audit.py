from datetime import datetime

from app.schemas.base import APIModel


class AuditLogResponse(APIModel):
    id: str
    actor_id: str | None
    entity_type: str
    entity_id: str | None
    action: str
    payload: dict
    created_at: datetime
