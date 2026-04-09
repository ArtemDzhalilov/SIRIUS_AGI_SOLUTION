from sqlalchemy.orm import Session

from app.db.models.entities import User
from app.schemas.auth import DemoLoginResponse, DemoUser


TOKEN_PREFIX = "demo-token"


def build_token(user_id: str) -> str:
    return f"{TOKEN_PREFIX}-{user_id}"


def parse_user_id_from_token(token: str) -> str | None:
    if not token.startswith(f"{TOKEN_PREFIX}-"):
        return None
    return token.removeprefix(f"{TOKEN_PREFIX}-")


def to_demo_user(user: User) -> DemoUser:
    return DemoUser.model_validate(user)


def authenticate_demo_user(email: str, db: Session) -> DemoLoginResponse | None:
    user = db.query(User).filter(User.email == email, User.is_active.is_(True)).first()
    if user is None:
        return None
    return DemoLoginResponse(
        access_token=build_token(user.id),
        token_type="bearer",
        user=to_demo_user(user),
    )


def get_demo_user_by_token(token: str, db: Session) -> DemoUser | None:
    user_id = parse_user_id_from_token(token)
    if user_id is None:
        return None
    user = db.query(User).filter(User.id == user_id, User.is_active.is_(True)).first()
    if user is None:
        return None
    return to_demo_user(user)
