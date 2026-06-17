from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from app.db.database import get_session
from app.db.models import Aircraft, User, Defect
from app.schemas.aircraft import AircraftResponse
from app.core.security import get_current_user, RoleChecker
from app.services.aircraft_service import (
    get_aircraft_list,
    get_aircraft_by_id,
    ground_aircraft,
    ready_aircraft
)

router = APIRouter()

def decorate_aircraft(session: Session, aircraft: Aircraft) -> AircraftResponse:
    # Fetch active defects
    active_defects = session.exec(
        select(Defect).where(Defect.aircraft_id == aircraft.id, Defect.status == "ACTIVE")
    ).all()
    
    defect_count = len(active_defects)
    
    # Calculate highest active severity
    active_severity = None
    if active_defects:
        severities = [d.severity for d in active_defects]
        # Priority: CRITICAL > HIGH > MEDIUM > LOW
        priority = {"CRITICAL": 4, "HIGH": 3, "MEDIUM": 2, "LOW": 1}
        sorted_severities = sorted(severities, key=lambda s: priority.get(s, 0), reverse=True)
        active_severity = sorted_severities[0]
        
    return AircraftResponse(
        id=aircraft.id,
        registration=aircraft.registration,
        aircraft_type=aircraft.aircraft_type,
        base_id=aircraft.base_id,
        status=aircraft.status,
        tbo_remaining_hours=aircraft.tbo_remaining_hours,
        created_at=aircraft.created_at,
        defect_count=defect_count,
        active_defect_severity=active_severity
    )

@router.get("", response_model=List[AircraftResponse])
def list_aircraft(
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    aircraft_list = get_aircraft_list(session)
    return [decorate_aircraft(session, ac) for ac in aircraft_list]

@router.get("/{id}", response_model=AircraftResponse)
def get_aircraft(
    id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    ac = get_aircraft_by_id(session, id)
    if not ac:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Aircraft not found")
    return decorate_aircraft(session, ac)

@router.patch("/{id}/ground", response_model=AircraftResponse)
def patch_ground_aircraft(
    id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(RoleChecker(["MAINTENANCE_OFFICER", "ADMIN"]))
):
    ac = ground_aircraft(session, id, current_user)
    return decorate_aircraft(session, ac)

@router.patch("/{id}/ready", response_model=AircraftResponse)
def patch_ready_aircraft(
    id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(RoleChecker(["MAINTENANCE_OFFICER", "ADMIN"]))
):
    ac = ready_aircraft(session, id, current_user)
    return decorate_aircraft(session, ac)
