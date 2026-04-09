from sqlalchemy.orm import Session
from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_current_user
from app.db.models.entities import PointsTransaction, StudentProfile, User, UserRole
from app.db.session import get_db
from app.schemas.auth import DemoUser
from app.schemas.admin import PointsTransactionResponse
from app.schemas.profile import ProfileResponse, ProfileUpdate
from app.services.serializers import profile_to_response


router = APIRouter()


@router.get("/me", response_model=ProfileResponse)
def read_profile(
    current_user: DemoUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileResponse:
    user = db.query(User).filter(User.id == current_user.id).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return profile_to_response(db, user)


@router.patch("/me", response_model=ProfileResponse)
def update_profile(
    payload: ProfileUpdate,
    current_user: DemoUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileResponse:
    user = db.query(User).filter(User.id == current_user.id).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if profile is None:
        if user.role != UserRole.STUDENT.value:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Profile editing is available only for student profile")
        profile = StudentProfile(user_id=user.id, bio="", skills=[])
        db.add(profile)
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(profile, field, value)
    db.commit()
    db.refresh(profile)
    return profile_to_response(db, user)


@router.get("/me/points", response_model=list[PointsTransactionResponse])
def read_my_points(
    current_user: DemoUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[PointsTransactionResponse]:
    transactions = (
        db.query(PointsTransaction)
        .filter(PointsTransaction.student_id == current_user.id)
        .order_by(PointsTransaction.created_at.desc())
        .all()
    )
    return [PointsTransactionResponse.model_validate(item) for item in transactions]
