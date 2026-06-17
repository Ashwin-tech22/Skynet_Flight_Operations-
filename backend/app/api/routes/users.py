from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from app.db.database import get_session
from app.db.models import User, Base
from app.schemas.user import UserResponse
from app.core.security import get_current_user

router = APIRouter()

@router.get("", response_model=List[UserResponse])
def list_users(session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    users = session.exec(select(User)).all()
    for user in users:
        if user.base_id:
            user.base = session.get(Base, user.base_id)
    return users

@router.get("/{id}", response_model=UserResponse)
def get_user(id: int, session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    user = session.get(User, id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if user.base_id:
        user.base = session.get(Base, user.base_id)
    return user
