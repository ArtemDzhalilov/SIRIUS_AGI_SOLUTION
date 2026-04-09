from datetime import datetime

from app.schemas.base import APIModel


class MessageResponse(APIModel):
    id: str
    task_id: str
    author_id: str
    author_name: str
    body: str
    created_at: datetime


class MessageCreate(APIModel):
    body: str
