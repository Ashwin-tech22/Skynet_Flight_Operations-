from datetime import datetime
from typing import Optional, List
from sqlmodel import SQLModel, Field, Relationship

class Base(SQLModel, table=True):
    __tablename__ = "bases"
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    code: str = Field(index=True, unique=True)
    location: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationships
    users: List["User"] = Relationship(back_populates="base")
    aircraft: List["Aircraft"] = Relationship(back_populates="base")
    sorties: List["Sortie"] = Relationship(back_populates="base")

class User(SQLModel, table=True):
    __tablename__ = "users"
    id: Optional[int] = Field(default=None, primary_key=True)
    full_name: str
    email: str = Field(index=True, unique=True)
    role: str  # ADMIN, DISPATCHER, INSTRUCTOR, CFI, CADET, MAINTENANCE_OFFICER
    base_id: Optional[int] = Field(default=None, foreign_key="bases.id")
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationships
    base: Optional[Base] = Relationship(back_populates="users")
    reported_defects: List["Defect"] = Relationship(back_populates="reporter")
    
    # Sorties where this user is the cadet
    cadet_sorties: List["Sortie"] = Relationship(
        back_populates="cadet", 
        sa_relationship_kwargs={"foreign_keys": "Sortie.cadet_id"}
    )
    # Sorties where this user is the instructor
    instructor_sorties: List["Sortie"] = Relationship(
        back_populates="instructor", 
        sa_relationship_kwargs={"foreign_keys": "Sortie.instructor_id"}
    )

class Aircraft(SQLModel, table=True):
    __tablename__ = "aircraft"
    id: Optional[int] = Field(default=None, primary_key=True)
    registration: str = Field(index=True, unique=True)
    aircraft_type: str
    base_id: Optional[int] = Field(default=None, foreign_key="bases.id")
    status: str  # READY, SCHEDULED, AIRBORNE, LANDED, GROUNDED, MAINTENANCE
    tbo_remaining_hours: float
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationships
    base: Optional[Base] = Relationship(back_populates="aircraft")
    sorties: List["Sortie"] = Relationship(back_populates="aircraft")
    defects: List["Defect"] = Relationship(back_populates="aircraft")

class Sortie(SQLModel, table=True):
    __tablename__ = "sorties"
    id: Optional[int] = Field(default=None, primary_key=True)
    sortie_number: str = Field(index=True, unique=True)
    cadet_id: Optional[int] = Field(default=None, foreign_key="users.id")
    instructor_id: Optional[int] = Field(default=None, foreign_key="users.id")
    aircraft_id: Optional[int] = Field(default=None, foreign_key="aircraft.id")
    base_id: Optional[int] = Field(default=None, foreign_key="bases.id")
    lesson_type: str
    scheduled_start: datetime
    scheduled_end: datetime
    actual_start: Optional[datetime] = Field(default=None)
    actual_end: Optional[datetime] = Field(default=None)
    status: str  # SCHEDULED, RELEASED, AIRBORNE, LANDED, TRAINING_SUBMITTED, TRAINING_APPROVED, CLOSED, CANCELLED, AIRCRAFT_GROUNDED, RECOVERY_REQUIRED
    delay_minutes: int = Field(default=0)
    recovery_decision: Optional[str] = Field(default=None)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationships
    cadet: Optional[User] = Relationship(
        back_populates="cadet_sorties",
        sa_relationship_kwargs={"foreign_keys": "Sortie.cadet_id"}
    )
    instructor: Optional[User] = Relationship(
        back_populates="instructor_sorties",
        sa_relationship_kwargs={"foreign_keys": "Sortie.instructor_id"}
    )
    aircraft: Optional[Aircraft] = Relationship(back_populates="sorties")
    base: Optional[Base] = Relationship(back_populates="sorties")
    training_progress: Optional["TrainingProgress"] = Relationship(
        back_populates="sortie",
        sa_relationship_kwargs={"uselist": False}
    )
    defects: List["Defect"] = Relationship(back_populates="sortie")

class TrainingProgress(SQLModel, table=True):
    __tablename__ = "training_progress"
    id: Optional[int] = Field(default=None, primary_key=True)
    sortie_id: int = Field(foreign_key="sorties.id", unique=True)
    cadet_id: int = Field(foreign_key="users.id")
    instructor_id: int = Field(foreign_key="users.id")
    lesson_type: str
    maneuver_score: int
    communication_score: int
    situational_awareness_score: int
    remarks: str
    status: str  # DRAFT, SUBMITTED, APPROVED, REJECTED
    submitted_at: Optional[datetime] = Field(default=None)
    approved_by: Optional[int] = Field(default=None, foreign_key="users.id")
    approved_at: Optional[datetime] = Field(default=None)

    # Relationships
    sortie: Optional[Sortie] = Relationship(back_populates="training_progress")

class Defect(SQLModel, table=True):
    __tablename__ = "defects"
    id: Optional[int] = Field(default=None, primary_key=True)
    aircraft_id: int = Field(foreign_key="aircraft.id")
    sortie_id: Optional[int] = Field(default=None, foreign_key="sorties.id")
    reported_by: int = Field(foreign_key="users.id")
    severity: str  # LOW, MEDIUM, HIGH, CRITICAL
    description: str
    status: str = Field(default="ACTIVE")  # ACTIVE, RESOLVED
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationships
    aircraft: Optional[Aircraft] = Relationship(back_populates="defects")
    sortie: Optional[Sortie] = Relationship(back_populates="defects")
    reporter: Optional[User] = Relationship(back_populates="reported_defects")

class AuditLog(SQLModel, table=True):
    __tablename__ = "audit_logs"
    id: Optional[int] = Field(default=None, primary_key=True)
    actor_id: Optional[int] = Field(default=None, foreign_key="users.id")
    action: str
    entity_type: str
    entity_id: int
    old_value: Optional[str] = Field(default=None)
    new_value: Optional[str] = Field(default=None)
    created_at: datetime = Field(default_factory=datetime.utcnow)
