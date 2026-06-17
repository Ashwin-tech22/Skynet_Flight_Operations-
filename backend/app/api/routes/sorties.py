from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from app.db.database import get_session
from app.db.models import Sortie, User, Aircraft, Base, TrainingProgress, Defect
from app.schemas.sortie import SortieCreate, SortieResponse, SortieRecoveryRequest
from app.core.security import get_current_user, RoleChecker
from app.services.sortie_service import (
    get_sortie_list,
    get_sortie_by_id,
    create_sortie,
    release_sortie,
    mark_airborne,
    mark_landed,
    cancel_sortie,
    close_sortie,
    add_recovery_decision
)
from app.api.routes.aircraft import decorate_aircraft
from app.schemas.user import UserResponse, BaseSchema

router = APIRouter()

def decorate_sortie(session: Session, sortie: Sortie) -> SortieResponse:
    # Hydrate relationships
    cadet_resp = None
    if sortie.cadet_id:
        cadet = session.get(User, sortie.cadet_id)
        if cadet:
            cadet_resp = UserResponse(
                id=cadet.id,
                full_name=cadet.full_name,
                email=cadet.email,
                role=cadet.role,
                base_id=cadet.base_id,
                created_at=cadet.created_at
            )
            
    inst_resp = None
    if sortie.instructor_id:
        inst = session.get(User, sortie.instructor_id)
        if inst:
            inst_resp = UserResponse(
                id=inst.id,
                full_name=inst.full_name,
                email=inst.email,
                role=inst.role,
                base_id=inst.base_id,
                created_at=inst.created_at
            )
            
    ac_resp = None
    if sortie.aircraft_id:
        ac = session.get(Aircraft, sortie.aircraft_id)
        if ac:
            ac_resp = decorate_aircraft(session, ac)

    return SortieResponse(
        id=sortie.id,
        sortie_number=sortie.sortie_number,
        cadet_id=sortie.cadet_id,
        instructor_id=sortie.instructor_id,
        aircraft_id=sortie.aircraft_id,
        base_id=sortie.base_id,
        lesson_type=sortie.lesson_type,
        scheduled_start=sortie.scheduled_start,
        scheduled_end=sortie.scheduled_end,
        actual_start=sortie.actual_start,
        actual_end=sortie.actual_end,
        status=sortie.status,
        delay_minutes=sortie.delay_minutes,
        recovery_decision=sortie.recovery_decision,
        created_at=sortie.created_at,
        updated_at=sortie.updated_at,
        cadet=cadet_resp,
        instructor=inst_resp,
        aircraft=ac_resp
    )

@router.post("", response_model=SortieResponse)
def post_create_sortie(
    data: SortieCreate,
    session: Session = Depends(get_session),
    current_user: User = Depends(RoleChecker(["DISPATCHER", "ADMIN"]))
):
    sortie = create_sortie(session, data, current_user)
    return decorate_sortie(session, sortie)

@router.get("", response_model=List[SortieResponse])
def list_sorties(
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    sorties = get_sortie_list(session, current_user)
    return [decorate_sortie(session, s) for s in sorties]

@router.get("/{id}", response_model=SortieResponse)
def get_sortie(
    id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    sortie = get_sortie_by_id(session, id, current_user)
    if not sortie:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sortie not found")
    return decorate_sortie(session, sortie)

@router.patch("/{id}/release", response_model=SortieResponse)
def patch_release_sortie(
    id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(RoleChecker(["DISPATCHER", "ADMIN"]))
):
    sortie = release_sortie(session, id, current_user)
    return decorate_sortie(session, sortie)

@router.patch("/{id}/airborne", response_model=SortieResponse)
def patch_mark_airborne(
    id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(RoleChecker(["DISPATCHER", "ADMIN"]))
):
    sortie = mark_airborne(session, id, current_user)
    return decorate_sortie(session, sortie)

@router.patch("/{id}/landed", response_model=SortieResponse)
def patch_mark_landed(
    id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(RoleChecker(["DISPATCHER", "ADMIN"]))
):
    sortie = mark_landed(session, id, current_user)
    return decorate_sortie(session, sortie)

@router.patch("/{id}/cancel", response_model=SortieResponse)
def patch_cancel_sortie(
    id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(RoleChecker(["DISPATCHER", "ADMIN"]))
):
    sortie = cancel_sortie(session, id, current_user)
    return decorate_sortie(session, sortie)

@router.patch("/{id}/recovery", response_model=SortieResponse)
def patch_recovery_decision(
    id: int,
    data: SortieRecoveryRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(RoleChecker(["DISPATCHER", "MAINTENANCE_OFFICER", "ADMIN"]))
):
    sortie = add_recovery_decision(session, id, data.recovery_decision, current_user)
    return decorate_sortie(session, sortie)

@router.patch("/{id}/close", response_model=SortieResponse)
def patch_close_sortie(
    id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(RoleChecker(["DISPATCHER", "ADMIN"]))
):
    sortie = close_sortie(session, id, current_user)
    return decorate_sortie(session, sortie)
