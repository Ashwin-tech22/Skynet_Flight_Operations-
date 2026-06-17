from datetime import datetime
from pydantic import BaseModel, Field, field_validator
from typing import Optional

class TrainingProgressCreate(BaseModel):
    sortie_id: int
    cadet_id: int
    instructor_id: int
    lesson_type: str
    maneuver_score: int = Field(..., ge=1, le=5, description="Score must be between 1 and 5")
    communication_score: int = Field(..., ge=1, le=5, description="Score must be between 1 and 5")
    situational_awareness_score: int = Field(..., ge=1, le=5, description="Score must be between 1 and 5")
    remarks: str

    @field_validator("remarks")
    @classmethod
    def remarks_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Remarks cannot be empty")
        return v.strip()

class TrainingProgressApprove(BaseModel):
    pass

class TrainingProgressReject(BaseModel):
    remarks: str

    @field_validator("remarks")
    @classmethod
    def remarks_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Rejection remarks/reason cannot be empty")
        return v.strip()

class TrainingProgressResponse(BaseModel):
    id: int
    sortie_id: int
    cadet_id: int
    instructor_id: int
    lesson_type: str
    maneuver_score: int
    communication_score: int
    situational_awareness_score: int
    remarks: str
    status: str
    submitted_at: Optional[datetime] = None
    approved_by: Optional[int] = None
    approved_at: Optional[datetime] = None

    class Config:
        from_attributes = True
