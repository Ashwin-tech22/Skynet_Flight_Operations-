from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlmodel import Session, select
from app.db.database import get_session
from app.db.models import AuditLog, User
from app.schemas.audit_log import AuditLogResponse
from app.core.security import get_current_user

router = APIRouter()

@router.get("", response_model=List[AuditLogResponse])
def get_audit_logs(
    entity_type: Optional[str] = None,
    entity_id: Optional[int] = None,
    actor_role: Optional[str] = None,
    action: Optional[str] = None,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    query = select(AuditLog)
    
    if entity_type:
        query = query.where(AuditLog.entity_type == entity_type)
    if entity_id is not None:
        query = query.where(AuditLog.entity_id == entity_id)
    if action:
        query = query.where(AuditLog.action == action)
        
    if actor_role:
        query = query.join(User, AuditLog.actor_id == User.id).where(User.role == actor_role)
        
    results = session.exec(query.order_by(AuditLog.created_at.desc())).all()
    
    # Hydrate actor names and roles
    response_logs = []
    for log in results:
        actor_name = "System"
        role_str = "SYSTEM"
        if log.actor_id:
            actor = session.get(User, log.actor_id)
            if actor:
                actor_name = actor.full_name
                role_str = actor.role
                
        response_logs.append(
            AuditLogResponse(
                id=log.id,
                actor_id=log.actor_id,
                action=log.action,
                entity_type=log.entity_type,
                entity_id=log.entity_id,
                old_value=log.old_value,
                new_value=log.new_value,
                created_at=log.created_at,
                actor_name=actor_name,
                actor_role=role_str
            )
        )
        
    return response_logs
