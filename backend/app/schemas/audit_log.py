from datetime import datetime
from pydantic import BaseModel
from typing import Optional

class AuditLogResponse(BaseModel):
    id: int
    actor_id: Optional[int] = None
    action: str
    entity_type: str
    entity_id: int
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    created_at: datetime
    
    actor_name: Optional[str] = None
    actor_role: Optional[str] = None

    class Config:
        from_attributes = True
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }
