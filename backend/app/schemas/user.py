from datetime import datetime

from app.schemas.base import APIModel


class UserResponse(APIModel):
    id: str
    email: str
    full_name: str
    role: str
    is_active: bool
    created_at: datetime


class UserRoleUpdate(APIModel):
    role: str
