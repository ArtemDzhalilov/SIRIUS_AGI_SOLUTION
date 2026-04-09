from fastapi import APIRouter

from app.db.session import check_database_connection


router = APIRouter()


@router.get("/health")
def healthcheck() -> dict[str, str]:
    database_status = "up" if check_database_connection() else "down"
    overall_status = "ok" if database_status == "up" else "degraded"
    return {
        "status": overall_status,
        "database": database_status,
    }
