from datetime import datetime
from pydantic import BaseModel
from typing import Optional

class AircraftResponse(BaseModel):
    id: int
    registration: str
    aircraft_type: str
    base_id: Optional[int] = None
    status: str
    tbo_remaining_hours: float
    created_at: datetime
    defect_count: int = 0
    active_defect_severity: Optional[str] = None

    class Config:
        from_attributes = True
