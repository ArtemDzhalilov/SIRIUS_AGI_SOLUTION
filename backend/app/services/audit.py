from sqlalchemy.orm import Session

from app.db.models.entities import AuditLog


def log_action(
    db: Session,
    *,
    actor_id: str | None,
    entity_type: str,
    entity_id: str | None,
    action: str,
    payload: dict | None = None,
) -> None:
    db.add(
        AuditLog(
            actor_id=actor_id,
            entity_type=entity_type,
            entity_id=entity_id,
            action=action,
            payload=payload or {},
        )
    )
