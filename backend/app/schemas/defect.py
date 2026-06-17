from datetime import datetime
from pydantic import BaseModel, Field, field_validator
from typing import Optional

class DefectCreate(BaseModel):
    aircraft_id: int
    sortie_id: Optional[int] = None
    severity: str  # LOW, MEDIUM, HIGH, CRITICAL
    description: str

    @field_validator("severity")
    @classmethod
    def validate_severity(cls, v: str) -> str:
        valid_severities = {"LOW", "MEDIUM", "HIGH", "CRITICAL"}
        if v.upper() not in valid_severities:
            raise ValueError(f"Severity must be one of {valid_severities}")
        return v.upper()

    @field_validator("description")
    @classmethod
    def description_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Description cannot be empty")
        return v.strip()

class DefectResponse(BaseModel):
    id: int
    aircraft_id: int
    sortie_id: Optional[int] = None
    reported_by: int
    severity: str
    description: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
        
class DefectDetailResponse(DefectResponse):
    reporter_name: Optional[str] = None
    aircraft_registration: Optional[str] = None
