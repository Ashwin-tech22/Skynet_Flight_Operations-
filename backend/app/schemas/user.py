from datetime import datetime
from pydantic import BaseModel
from typing import Optional

class BaseSchema(BaseModel):
    id: int
    name: str
    code: str
    location: str
    created_at: datetime

    class Config:
        from_attributes = True

class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    base_id: Optional[int] = None
    created_at: datetime
    base: Optional[BaseSchema] = None

    class Config:
        from_attributes = True
