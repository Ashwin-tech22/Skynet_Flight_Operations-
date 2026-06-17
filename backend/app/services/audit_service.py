from typing import Optional
from sqlmodel import Session
from app.db.models import AuditLog

def log_action(
    session: Session,
    actor_id: Optional[int],
    action: str,
    entity_type: str,
    entity_id: int,
    old_value: Optional[str] = None,
    new_value: Optional[str] = None
) -> AuditLog:
    log_entry = AuditLog(
        actor_id=actor_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        old_value=old_value,
        new_value=new_value
    )
    session.add(log_entry)
    session.commit()
    session.refresh(log_entry)
    return log_entry
