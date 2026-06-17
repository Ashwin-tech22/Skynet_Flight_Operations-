from datetime import datetime
from pydantic import BaseModel
from typing import Optional
from app.schemas.user import UserResponse
from app.schemas.aircraft import AircraftResponse

class SortieCreate(BaseModel):
    cadet_id: int
    instructor_id: int
    aircraft_id: int
    base_id: int
    lesson_type: str
    scheduled_start: datetime
    scheduled_end: datetime

class SortieRecoveryRequest(BaseModel):
    recovery_decision: str

class SortieResponse(BaseModel):
    id: int
    sortie_number: str
    cadet_id: Optional[int] = None
    instructor_id: Optional[int] = None
    aircraft_id: Optional[int] = None
    base_id: Optional[int] = None
    lesson_type: str
    scheduled_start: datetime
    scheduled_end: datetime
    actual_start: Optional[datetime] = None
    actual_end: Optional[datetime] = None
    status: str
    delay_minutes: int
    recovery_decision: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    # Nested relations
    cadet: Optional[UserResponse] = None
    instructor: Optional[UserResponse] = None
    aircraft: Optional[AircraftResponse] = None

    class Config:
        from_attributes = True
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }
class SortieDetailResponse(SortieResponse):
    pass
