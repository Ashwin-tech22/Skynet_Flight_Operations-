import pytest
from datetime import datetime
from fastapi.testclient import TestClient
from sqlmodel import SQLModel, create_engine, Session, select

from app.main import app
from app.db.database import get_session
from app.db.models import Base, User, Aircraft, Sortie, TrainingProgress, Defect, AuditLog
from app.core.security import create_access_token

# In-memory SQLite for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)

@pytest.fixture(name="session", scope="function")
def session_fixture():
    # Create the database tables
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        # Clear tables just in case
        session.exec(select(AuditLog)).all()
        session.exec(select(Defect)).all()
        session.exec(select(TrainingProgress)).all()
        session.exec(select(Sortie)).all()
        session.exec(select(Aircraft)).all()
        session.exec(select(User)).all()
        session.exec(select(Base)).all()
        session.commit()
        
        # Seed test data
        b_mfc = Base(name="Test Base", code="TB", location="Test Location")
        session.add(b_mfc)
        session.commit()
        session.refresh(b_mfc)
        
        # Users
        admin = User(id=1, full_name="Test Admin", email="admin@test.com", role="ADMIN", base_id=b_mfc.id)
        dispatcher = User(id=2, full_name="Test Dispatcher", email="dispatcher@test.com", role="DISPATCHER", base_id=b_mfc.id)
        instructor = User(id=3, full_name="Test Instructor", email="instructor@test.com", role="INSTRUCTOR", base_id=b_mfc.id)
        cfi = User(id=4, full_name="Test CFI", email="cfi@test.com", role="CFI", base_id=b_mfc.id)
        cadet = User(id=5, full_name="Test Cadet", email="cadet@test.com", role="CADET", base_id=b_mfc.id)
        maintenance = User(id=6, full_name="Test Maintenance", email="maintenance@test.com", role="MAINTENANCE_OFFICER", base_id=b_mfc.id)
        
        session.add_all([admin, dispatcher, instructor, cfi, cadet, maintenance])
        session.commit()
        
        # Aircraft
        ac_ready = Aircraft(id=1, registration="VT-RDY", aircraft_type="Cessna 172", base_id=b_mfc.id, status="READY", tbo_remaining_hours=100.0)
        ac_grd = Aircraft(id=2, registration="VT-GRD", aircraft_type="Piper PA-28", base_id=b_mfc.id, status="GROUNDED", tbo_remaining_hours=40.0)
        session.add_all([ac_ready, ac_grd])
        session.commit()
        
        # Sortie (Scheduled and Landed)
        s_sched = Sortie(
            id=1,
            sortie_number="SO-TST1",
            cadet_id=cadet.id,
            instructor_id=instructor.id,
            aircraft_id=ac_ready.id,
            base_id=b_mfc.id,
            lesson_type="Circuit Flight",
            scheduled_start=pytest.datetime_now,
            scheduled_end=pytest.datetime_now,
            status="SCHEDULED"
        )
        session.add(s_sched)
        session.commit()
        
        yield session
        
    SQLModel.metadata.drop_all(engine)

@pytest.fixture(name="client")
def client_fixture(session):
    def get_session_override():
        return session
        
    app.dependency_overrides[get_session] = get_session_override
    client = TestClient(app)
    yield client
    app.dependency_overrides.clear()

# Helper fixtures for user headers
@pytest.fixture
def admin_headers():
    token = create_access_token(subject="1", role="ADMIN")
    return {"Authorization": f"Bearer {token}"}

@pytest.fixture
def dispatcher_headers():
    token = create_access_token(subject="2", role="DISPATCHER")
    return {"Authorization": f"Bearer {token}"}

@pytest.fixture
def instructor_headers():
    token = create_access_token(subject="3", role="INSTRUCTOR")
    return {"Authorization": f"Bearer {token}"}

@pytest.fixture
def cfi_headers():
    token = create_access_token(subject="4", role="CFI")
    return {"Authorization": f"Bearer {token}"}

@pytest.fixture
def cadet_headers():
    token = create_access_token(subject="5", role="CADET")
    return {"Authorization": f"Bearer {token}"}

@pytest.fixture
def maintenance_headers():
    token = create_access_token(subject="6", role="MAINTENANCE_OFFICER")
    return {"Authorization": f"Bearer {token}"}

# Workaround for dates in test session
pytest.datetime_now = datetime.utcnow()
