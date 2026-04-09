from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.security import authenticate_demo_user
from app.db.session import get_db
from app.schemas.auth import DemoLoginRequest, DemoLoginResponse, DemoUser


router = APIRouter()


@router.post("/demo-login", response_model=DemoLoginResponse)
def demo_login(payload: DemoLoginRequest, db: Session = Depends(get_db)) -> DemoLoginResponse:
    auth_result = authenticate_demo_user(payload.email, db)
    if auth_result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Demo user not found",
        )
    return auth_result


@router.get("/me", response_model=DemoUser)
def read_me(current_user: DemoUser = Depends(get_current_user)) -> DemoUser:
    return current_user
