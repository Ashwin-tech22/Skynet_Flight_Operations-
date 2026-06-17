from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from app.db.database import get_session
from app.db.models import TrainingProgress, User, Sortie
from app.schemas.training_progress import (
    TrainingProgressCreate,
    TrainingProgressResponse,
    TrainingProgressReject
)
from app.core.security import get_current_user, RoleChecker
from app.services.training_service import (
    submit_training_progress,
    approve_training_progress,
    reject_training_progress,
    get_training_progress_by_sortie
)

router = APIRouter()

@router.post("", response_model=TrainingProgressResponse)
def post_submit_progress(
    data: TrainingProgressCreate,
    session: Session = Depends(get_session),
    current_user: User = Depends(RoleChecker(["INSTRUCTOR", "ADMIN"]))
):
    progress = submit_training_progress(session, data, current_user)
    return progress

@router.get("/{sortie_id}", response_model=TrainingProgressResponse)
def get_progress(
    sortie_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    progress = get_training_progress_by_sortie(session, sortie_id)
    if not progress:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Training progress not found for this sortie."
        )
        
    # RBAC rule: Cadet can view approved progress only
    if current_user.role == "CADET":
        if progress.cadet_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot view training progress for another cadet's sortie."
            )
        if progress.status != "APPROVED":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cadets can only view approved training progress."
            )
            
    # RBAC rule: Instructor can only view assigned sorties
    elif current_user.role == "INSTRUCTOR":
        if progress.instructor_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot view training progress for a sortie not assigned to you."
            )
            
    return progress

@router.patch("/{id}/approve", response_model=TrainingProgressResponse)
def patch_approve_progress(
    id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(RoleChecker(["CFI", "ADMIN"]))
):
    progress = approve_training_progress(session, id, current_user)
    return progress

@router.patch("/{id}/reject", response_model=TrainingProgressResponse)
def patch_reject_progress(
    id: int,
    data: TrainingProgressReject,
    session: Session = Depends(get_session),
    current_user: User = Depends(RoleChecker(["CFI", "ADMIN"]))
):
    progress = reject_training_progress(session, id, data.remarks, current_user)
    return progress
