from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from app.db.database import get_session
from app.db.models import User, Base
from app.schemas.auth import LoginRequest, TokenResponse
from app.schemas.user import UserResponse
from app.core.security import create_access_token, get_current_user

router = APIRouter()

@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, session: Session = Depends(get_session)):
    # Look up user by email
    user = session.exec(select(User).where(User.email == data.email)).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email. Use a seed email like admin@airman.com, dispatcher@airman.com, rao@airman.com, cfi@airman.com, arjun@airman.com, or maintenance@airman.com"
        )
        
    token = create_access_token(subject=str(user.id), role=user.role)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role
    }

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user), session: Session = Depends(get_session)):
    # Eagerly load base if present
    if current_user.base_id:
        current_user.base = session.get(Base, current_user.base_id)
    return current_user
