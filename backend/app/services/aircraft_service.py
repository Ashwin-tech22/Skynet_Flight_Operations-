from typing import List, Optional
from fastapi import HTTPException, status
from sqlmodel import Session, select
from app.db.models import Aircraft, Defect, Sortie, User
from app.services.audit_service import log_action

def get_aircraft_list(session: Session) -> List[Aircraft]:
    return session.exec(select(Aircraft)).all()

def get_aircraft_by_id(session: Session, aircraft_id: int) -> Optional[Aircraft]:
    return session.get(Aircraft, aircraft_id)

def get_aircraft_defects(session: Session, aircraft_id: int) -> List[Defect]:
    return session.exec(select(Defect).where(Defect.aircraft_id == aircraft_id)).all()

def ground_aircraft(session: Session, aircraft_id: int, actor: User) -> Aircraft:
    aircraft = session.get(Aircraft, aircraft_id)
    if not aircraft:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Aircraft not found")
        
    old_status = aircraft.status
    if old_status == "GROUNDED":
        return aircraft
        
    aircraft.status = "GROUNDED"
    session.add(aircraft)
    session.commit()
    session.refresh(aircraft)
    
    log_action(
        session=session,
        actor_id=actor.id,
        action="AIRCRAFT_GROUNDED",
        entity_type="AIRCRAFT",
        entity_id=aircraft.id,
        old_value=old_status,
        new_value="GROUNDED"
    )
    return aircraft

def ready_aircraft(session: Session, aircraft_id: int, actor: User) -> Aircraft:
    aircraft = session.get(Aircraft, aircraft_id)
    if not aircraft:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Aircraft not found")
        
    # Check if there are active defects
    active_defects = session.exec(
        select(Defect).where(Defect.aircraft_id == aircraft_id, Defect.status == "ACTIVE")
    ).all()
    if active_defects:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot mark aircraft ready while active defects exist."
        )
        
    old_status = aircraft.status
    if old_status == "READY":
        return aircraft
        
    aircraft.status = "READY"
    session.add(aircraft)
    session.commit()
    session.refresh(aircraft)
    
    log_action(
        session=session,
        actor_id=actor.id,
        action="AIRCRAFT_READY",
        entity_type="AIRCRAFT",
        entity_id=aircraft.id,
        old_value=old_status,
        new_value="READY"
    )
    return aircraft

def create_defect(
    session: Session,
    aircraft_id: int,
    description: str,
    severity: str,
    reported_by: int,
    sortie_id: Optional[int] = None
) -> Defect:
    aircraft = session.get(Aircraft, aircraft_id)
    if not aircraft:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Aircraft not found")
        
    # Create the defect
    defect = Defect(
        aircraft_id=aircraft_id,
        sortie_id=sortie_id,
        reported_by=reported_by,
        severity=severity,
        description=description,
        status="ACTIVE"
    )
    session.add(defect)
    session.commit()
    session.refresh(defect)
    
    # Audit defect creation
    log_action(
        session=session,
        actor_id=reported_by,
        action="DEFECT_CREATED",
        entity_type="DEFECT",
        entity_id=defect.id,
        new_value=f"ACTIVE (Severity: {severity})"
    )
    
    # Rule: Ground the aircraft
    old_aircraft_status = aircraft.status
    if aircraft.status != "GROUNDED":
        aircraft.status = "GROUNDED"
        session.add(aircraft)
        session.commit()
        session.refresh(aircraft)
        
        log_action(
            session=session,
            actor_id=reported_by,
            action="AIRCRAFT_GROUNDED",
            entity_type="AIRCRAFT",
            entity_id=aircraft.id,
            old_value=old_aircraft_status,
            new_value="GROUNDED"
        )
        
    # Rule: If defect is reported after landing (on a landed sortie), update sortie status
    if sortie_id:
        sortie = session.get(Sortie, sortie_id)
        if sortie and sortie.status in ["LANDED", "TRAINING_SUBMITTED", "TRAINING_APPROVED"]:
            old_sortie_status = sortie.status
            # Update status to AIRCRAFT_GROUNDED
            sortie.status = "AIRCRAFT_GROUNDED"
            session.add(sortie)
            session.commit()
            
            log_action(
                session=session,
                actor_id=reported_by,
                action="SORTIE_GROUNDED_BY_DEFECT",
                entity_type="SORTIE",
                entity_id=sortie.id,
                old_value=old_sortie_status,
                new_value="AIRCRAFT_GROUNDED"
            )
            
    return defect

def resolve_defect(session: Session, defect_id: int, actor: User) -> Defect:
    defect = session.get(Defect, defect_id)
    if not defect:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Defect not found")
        
    if defect.status == "RESOLVED":
        return defect
        
    defect.status = "RESOLVED"
    session.add(defect)
    session.commit()
    session.refresh(defect)
    
    log_action(
        session=session,
        actor_id=actor.id,
        action="DEFECT_RESOLVED",
        entity_type="DEFECT",
        entity_id=defect.id,
        old_value="ACTIVE",
        new_value="RESOLVED"
    )
    
    # Rule: If no active defects remain, mark the aircraft as READY
    aircraft = session.get(Aircraft, defect.aircraft_id)
    if aircraft:
        active_defects = session.exec(
            select(Defect).where(Defect.aircraft_id == aircraft.id, Defect.status == "ACTIVE")
        ).all()
        if not active_defects:
            old_ac_status = aircraft.status
            aircraft.status = "READY"
            session.add(aircraft)
            session.commit()
            
            log_action(
                session=session,
                actor_id=actor.id,
                action="AIRCRAFT_READY",
                entity_type="AIRCRAFT",
                entity_id=aircraft.id,
                old_value=old_ac_status,
                new_value="READY"
            )
            
            # If the defect was tied to a sortie and the sortie was blocked, let's see if we should auto-adjust the sortie status
            if defect.sortie_id:
                sortie = session.get(Sortie, defect.sortie_id)
                if sortie and sortie.status == "AIRCRAFT_GROUNDED":
                    # Check if training is already approved, submitted, or just landed
                    # If training progress exists, restore to the corresponding state
                    new_status = "LANDED"
                    if sortie.training_progress:
                        if sortie.training_progress.status == "APPROVED":
                            new_status = "TRAINING_APPROVED"
                        elif sortie.training_progress.status == "SUBMITTED":
                            new_status = "TRAINING_SUBMITTED"
                    
                    old_sortie_status = sortie.status
                    sortie.status = new_status
                    session.add(sortie)
                    session.commit()
                    
                    log_action(
                        session=session,
                        actor_id=actor.id,
                        action="SORTIE_RESTORED_AFTER_DEFECT_RESOLVED",
                        entity_type="SORTIE",
                        entity_id=sortie.id,
                        old_value=old_sortie_status,
                        new_value=new_status
                    )

    return defect
