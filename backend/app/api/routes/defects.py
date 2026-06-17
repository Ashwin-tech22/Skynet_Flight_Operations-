from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from app.db.database import get_session
from app.db.models import Defect, User, Aircraft
from app.schemas.defect import DefectCreate, DefectResponse, DefectDetailResponse
from app.core.security import get_current_user, RoleChecker
from app.services.aircraft_service import create_defect, resolve_defect

router = APIRouter()

def decorate_defect(session: Session, defect: Defect) -> DefectDetailResponse:
    reporter_name = None
    reporter = session.get(User, defect.reported_by)
    if reporter:
        reporter_name = reporter.full_name
        
    aircraft_reg = None
    aircraft = session.get(Aircraft, defect.aircraft_id)
    if aircraft:
        aircraft_reg = aircraft.registration
        
    return DefectDetailResponse(
        id=defect.id,
        aircraft_id=defect.aircraft_id,
        sortie_id=defect.sortie_id,
        reported_by=defect.reported_by,
        severity=defect.severity,
        description=defect.description,
        status=defect.status,
        created_at=defect.created_at,
        reporter_name=reporter_name,
        aircraft_registration=aircraft_reg
    )

@router.post("", response_model=DefectResponse)
def post_create_defect(
    data: DefectCreate,
    session: Session = Depends(get_session),
    current_user: User = Depends(RoleChecker(["MAINTENANCE_OFFICER", "INSTRUCTOR", "ADMIN"]))
):
    defect = create_defect(
        session=session,
        aircraft_id=data.aircraft_id,
        description=data.description,
        severity=data.severity,
        reported_by=current_user.id,
        sortie_id=data.sortie_id
    )
    return defect

@router.get("", response_model=List[DefectDetailResponse])
def list_defects(
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    defects = session.exec(select(Defect)).all()
    return [decorate_defect(session, d) for d in defects]

@router.get("/{id}", response_model=DefectDetailResponse)
def get_defect(
    id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    defect = session.get(Defect, id)
    if not defect:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Defect not found")
    return decorate_defect(session, defect)

@router.patch("/{id}/resolve", response_model=DefectResponse)
def patch_resolve_defect(
    id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(RoleChecker(["MAINTENANCE_OFFICER", "ADMIN"]))
):
    defect = resolve_defect(session, id, current_user)
    return defect
