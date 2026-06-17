from datetime import datetime
from typing import Optional
from fastapi import HTTPException, status
from sqlmodel import Session, select
from app.db.models import TrainingProgress, Sortie, User
from app.schemas.training_progress import TrainingProgressCreate
from app.services.audit_service import log_action

def get_training_progress_by_sortie(session: Session, sortie_id: int) -> Optional[TrainingProgress]:
    return session.exec(select(TrainingProgress).where(TrainingProgress.sortie_id == sortie_id)).first()

def submit_training_progress(
    session: Session,
    data: TrainingProgressCreate,
    actor: User
) -> TrainingProgress:
    sortie = session.get(Sortie, data.sortie_id)
    if not sortie:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sortie not found")
        
    # Rule: Only assigned instructor can submit training progress
    if sortie.instructor_id != actor.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the assigned instructor can submit training progress for this sortie."
        )
        
    # Rule: Check sortie status - must be LANDED, AIRCRAFT_GROUNDED, or RECOVERY_REQUIRED (not SCHEDULED, RELEASED, or CLOSED)
    if sortie.status not in ["LANDED", "AIRCRAFT_GROUNDED", "RECOVERY_REQUIRED", "TRAINING_SUBMITTED", "TRAINING_APPROVED"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot submit training progress for a sortie in '{sortie.status}' state. Sortie must be landed first."
        )
        
    # Check if a training progress already exists
    progress = session.exec(
        select(TrainingProgress).where(TrainingProgress.sortie_id == data.sortie_id)
    ).first()
    
    if progress:
        # If it exists, update it
        progress.maneuver_score = data.maneuver_score
        progress.communication_score = data.communication_score
        progress.situational_awareness_score = data.situational_awareness_score
        progress.remarks = data.remarks
        progress.status = "SUBMITTED"
        progress.submitted_at = datetime.utcnow()
    else:
        # Create new progress
        progress = TrainingProgress(
            sortie_id=data.sortie_id,
            cadet_id=data.cadet_id,
            instructor_id=data.instructor_id,
            lesson_type=data.lesson_type,
            maneuver_score=data.maneuver_score,
            communication_score=data.communication_score,
            situational_awareness_score=data.situational_awareness_score,
            remarks=data.remarks,
            status="SUBMITTED",
            submitted_at=datetime.utcnow()
        )
        
    session.add(progress)
    
    # Update Sortie status
    old_sortie_status = sortie.status
    if sortie.status == "LANDED":
        sortie.status = "TRAINING_SUBMITTED"
        session.add(sortie)
        
    session.commit()
    session.refresh(progress)
    
    # Audit log
    log_action(
        session=session,
        actor_id=actor.id,
        action="TRAINING_SUBMITTED",
        entity_type="SORTIE",
        entity_id=sortie.id,
        old_value=old_sortie_status,
        new_value=sortie.status
    )
    
    return progress

def approve_training_progress(
    session: Session,
    progress_id: int,
    actor: User
) -> TrainingProgress:
    progress = session.get(TrainingProgress, progress_id)
    if not progress:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Training progress not found")
        
    if progress.status != "SUBMITTED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot approve training progress in '{progress.status}' status."
        )
        
    # Rule: CFI can approve
    if actor.role != "CFI" and actor.role != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a Chief Flying Instructor (CFI) can approve training progress."
        )
        
    progress.status = "APPROVED"
    progress.approved_by = actor.id
    progress.approved_at = datetime.utcnow()
    session.add(progress)
    
    # Update Sortie status
    sortie = session.get(Sortie, progress.sortie_id)
    if sortie:
        old_sortie_status = sortie.status
        if sortie.status == "TRAINING_SUBMITTED":
            sortie.status = "TRAINING_APPROVED"
            session.add(sortie)
            
        log_action(
            session=session,
            actor_id=actor.id,
            action="TRAINING_APPROVED",
            entity_type="SORTIE",
            entity_id=sortie.id,
            old_value=old_sortie_status,
            new_value=sortie.status
        )
        
    session.commit()
    session.refresh(progress)
    return progress

def reject_training_progress(
    session: Session,
    progress_id: int,
    rejection_remarks: str,
    actor: User
) -> TrainingProgress:
    progress = session.get(TrainingProgress, progress_id)
    if not progress:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Training progress not found")
        
    if progress.status != "SUBMITTED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot reject training progress in '{progress.status}' status."
        )
        
    # Rule: CFI can reject
    if actor.role != "CFI" and actor.role != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a Chief Flying Instructor (CFI) can reject training progress."
        )
        
    progress.status = "REJECTED"
    progress.remarks = f"{progress.remarks} | REJECTED BY CFI: {rejection_remarks}"
    session.add(progress)
    
    # Update Sortie status back to LANDED
    sortie = session.get(Sortie, progress.sortie_id)
    if sortie:
        old_sortie_status = sortie.status
        if sortie.status == "TRAINING_SUBMITTED":
            sortie.status = "LANDED"
            session.add(sortie)
            
        log_action(
            session=session,
            actor_id=actor.id,
            action="TRAINING_REJECTED",
            entity_type="SORTIE",
            entity_id=sortie.id,
            old_value=old_sortie_status,
            new_value=sortie.status
        )
        
    session.commit()
    session.refresh(progress)
    return progress
