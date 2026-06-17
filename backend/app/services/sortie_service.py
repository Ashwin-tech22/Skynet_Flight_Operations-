from datetime import datetime
from typing import List, Optional
from fastapi import HTTPException, status
from sqlmodel import Session, select, func
from app.db.models import Sortie, Aircraft, User, Base, TrainingProgress, Defect
from app.schemas.sortie import SortieCreate
from app.services.audit_service import log_action

def get_sortie_list(session: Session, current_user: User) -> List[Sortie]:
    query = select(Sortie)
    # RBAC rule:
    # Cadet can view only own sorties.
    if current_user.role == "CADET":
        query = query.where(Sortie.cadet_id == current_user.id)
    # Instructor can view only assigned sorties.
    elif current_user.role == "INSTRUCTOR":
        query = query.where(Sortie.instructor_id == current_user.id)
    
    return session.exec(query).all()

def get_sortie_by_id(session: Session, sortie_id: int, current_user: User) -> Optional[Sortie]:
    sortie = session.get(Sortie, sortie_id)
    if not sortie:
        return None
        
    # RBAC checks
    if current_user.role == "CADET" and sortie.cadet_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cadets can only access their own sorties."
        )
    elif current_user.role == "INSTRUCTOR" and sortie.instructor_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Instructors can only access their assigned sorties."
        )
        
    return sortie

def create_sortie(session: Session, data: SortieCreate, actor: User) -> Sortie:
    # Check if aircraft exists and is ready
    aircraft = session.get(Aircraft, data.aircraft_id)
    if not aircraft:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Aircraft not found")
        
    if aircraft.status == "GROUNDED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Grounded aircraft ({aircraft.registration}) cannot be assigned to a new sortie."
        )
        
    # Validate other references
    cadet = session.get(User, data.cadet_id)
    if not cadet or cadet.role != "CADET":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid cadet selected")
        
    instructor = session.get(User, data.instructor_id)
    if not instructor or instructor.role != "INSTRUCTOR":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid instructor selected")
        
    base = session.get(Base, data.base_id)
    if not base:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid base selected")
        
    # Generate unique sortie number
    count = session.exec(select(func.count(Sortie.id))).one()
    sortie_number = f"SO-{1000 + count + 1}"
    
    sortie = Sortie(
        sortie_number=sortie_number,
        cadet_id=data.cadet_id,
        instructor_id=data.instructor_id,
        aircraft_id=data.aircraft_id,
        base_id=data.base_id,
        lesson_type=data.lesson_type,
        scheduled_start=data.scheduled_start,
        scheduled_end=data.scheduled_end,
        status="SCHEDULED",
        delay_minutes=0
    )
    
    session.add(sortie)
    session.commit()
    session.refresh(sortie)
    
    log_action(
        session=session,
        actor_id=actor.id,
        action="SORTIE_CREATED",
        entity_type="SORTIE",
        entity_id=sortie.id,
        new_value="SCHEDULED"
    )
    
    return sortie

def release_sortie(session: Session, sortie_id: int, actor: User) -> Sortie:
    sortie = session.get(Sortie, sortie_id)
    if not sortie:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sortie not found")
        
    if sortie.status != "SCHEDULED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid transition. Cannot release sortie in '{sortie.status}' status."
        )
        
    # Rule: Grounded aircraft cannot be released
    aircraft = session.get(Aircraft, sortie.aircraft_id)
    if aircraft and aircraft.status == "GROUNDED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot release sortie. Aircraft {aircraft.registration} is GROUNDED."
        )
        
    old_status = sortie.status
    sortie.status = "RELEASED"
    sortie.updated_at = datetime.utcnow()
    session.add(sortie)
    session.commit()
    session.refresh(sortie)
    
    log_action(
        session=session,
        actor_id=actor.id,
        action="SORTIE_RELEASED",
        entity_type="SORTIE",
        entity_id=sortie.id,
        old_value=old_status,
        new_value="RELEASED"
    )
    return sortie

def mark_airborne(session: Session, sortie_id: int, actor: User) -> Sortie:
    sortie = session.get(Sortie, sortie_id)
    if not sortie:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sortie not found")
        
    if sortie.status != "RELEASED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid transition. Cannot mark airborne for sortie in '{sortie.status}' status."
        )
        
    old_status = sortie.status
    sortie.status = "AIRBORNE"
    sortie.actual_start = datetime.utcnow()
    sortie.updated_at = datetime.utcnow()
    session.add(sortie)
    
    # Rule: Aircraft becomes AIRBORNE when sortie is airborne
    aircraft = session.get(Aircraft, sortie.aircraft_id)
    if aircraft:
        old_ac_status = aircraft.status
        aircraft.status = "AIRBORNE"
        session.add(aircraft)
        log_action(
            session=session,
            actor_id=actor.id,
            action="AIRCRAFT_AIRBORNE",
            entity_type="AIRCRAFT",
            entity_id=aircraft.id,
            old_value=old_ac_status,
            new_value="AIRBORNE"
        )
        
    session.commit()
    session.refresh(sortie)
    
    log_action(
        session=session,
        actor_id=actor.id,
        action="SORTIE_AIRBORNE",
        entity_type="SORTIE",
        entity_id=sortie.id,
        old_value=old_status,
        new_value="AIRBORNE"
    )
    return sortie

def mark_landed(session: Session, sortie_id: int, actor: User) -> Sortie:
    sortie = session.get(Sortie, sortie_id)
    if not sortie:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sortie not found")
        
    if sortie.status != "AIRBORNE":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid transition. Cannot mark landed for sortie in '{sortie.status}' status."
        )
        
    old_status = sortie.status
    sortie.status = "LANDED"
    now = datetime.utcnow()
    sortie.actual_end = now
    
    # Calculate delay in minutes
    if sortie.scheduled_end and now > sortie.scheduled_end:
        delay = (now - sortie.scheduled_end).total_seconds() / 60
        sortie.delay_minutes = int(max(0, delay))
        
    sortie.updated_at = now
    session.add(sortie)
    
    # Rule: Aircraft becomes LANDED when sortie lands
    aircraft = session.get(Aircraft, sortie.aircraft_id)
    if aircraft:
        old_ac_status = aircraft.status
        aircraft.status = "LANDED"
        session.add(aircraft)
        log_action(
            session=session,
            actor_id=actor.id,
            action="AIRCRAFT_LANDED",
            entity_type="AIRCRAFT",
            entity_id=aircraft.id,
            old_value=old_ac_status,
            new_value="LANDED"
        )
        
    session.commit()
    session.refresh(sortie)
    
    log_action(
        session=session,
        actor_id=actor.id,
        action="SORTIE_LANDED",
        entity_type="SORTIE",
        entity_id=sortie.id,
        old_value=old_status,
        new_value="LANDED"
    )
    return sortie

def cancel_sortie(session: Session, sortie_id: int, actor: User) -> Sortie:
    sortie = session.get(Sortie, sortie_id)
    if not sortie:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sortie not found")
        
    if sortie.status not in ["SCHEDULED", "RELEASED"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel a sortie in '{sortie.status}' status."
        )
        
    old_status = sortie.status
    sortie.status = "CANCELLED"
    sortie.updated_at = datetime.utcnow()
    session.add(sortie)
    session.commit()
    session.refresh(sortie)
    
    log_action(
        session=session,
        actor_id=actor.id,
        action="SORTIE_CANCELLED",
        entity_type="SORTIE",
        entity_id=sortie.id,
        old_value=old_status,
        new_value="CANCELLED"
    )
    return sortie

def add_recovery_decision(session: Session, sortie_id: int, decision: str, actor: User) -> Sortie:
    sortie = session.get(Sortie, sortie_id)
    if not sortie:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sortie not found")
        
    # Check if there is an active defect reported on this sortie
    defect = session.exec(
        select(Defect).where(Defect.sortie_id == sortie_id, Defect.status == "ACTIVE")
    ).first()
    if not defect:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot add recovery decision when no active defects exist for this sortie."
        )
        
    old_status = sortie.status
    sortie.recovery_decision = decision
    
    # If the status was blocked in AIRCRAFT_GROUNDED, move to RECOVERY_REQUIRED
    if sortie.status == "AIRCRAFT_GROUNDED":
        sortie.status = "RECOVERY_REQUIRED"
        
    sortie.updated_at = datetime.utcnow()
    session.add(sortie)
    session.commit()
    session.refresh(sortie)
    
    log_action(
        session=session,
        actor_id=actor.id,
        action="SORTIE_RECOVERY_DECISION_ADDED",
        entity_type="SORTIE",
        entity_id=sortie.id,
        old_value=old_status,
        new_value=sortie.status
    )
    return sortie

def close_sortie(session: Session, sortie_id: int, actor: User) -> Sortie:
    sortie = session.get(Sortie, sortie_id)
    if not sortie:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sortie not found")
        
    # Rule: Sortie cannot close before CFI approval
    # Check normal transitions: must be in TRAINING_APPROVED or RECOVERY_REQUIRED (with training approved)
    if sortie.status not in ["TRAINING_APPROVED", "RECOVERY_REQUIRED"]:
        # Let's inspect the actual training progress if it was approved but the status was blocked by defect
        if not sortie.training_progress or sortie.training_progress.status != "APPROVED":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Sortie cannot close before CFI approval."
            )
            
    # Rule: Exception check: "Sortie cannot close until recovery decision is added"
    if sortie.status == "AIRCRAFT_GROUNDED":
        # Check if a recovery decision is recorded
        if not sortie.recovery_decision:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Sortie is blocked due to grounded aircraft. Cannot close until recovery decision is added."
            )
            
    old_status = sortie.status
    sortie.status = "CLOSED"
    sortie.updated_at = datetime.utcnow()
    session.add(sortie)
    session.commit()
    session.refresh(sortie)
    
    log_action(
        session=session,
        actor_id=actor.id,
        action="SORTIE_CLOSED",
        entity_type="SORTIE",
        entity_id=sortie.id,
        old_value=old_status,
        new_value="CLOSED"
    )
    return sortie
