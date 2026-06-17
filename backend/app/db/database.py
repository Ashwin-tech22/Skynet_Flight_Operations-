from datetime import datetime, timedelta
from sqlmodel import SQLModel, create_engine, Session, select
from app.core.config import settings
from app.db.models import Base, User, Aircraft, Sortie, TrainingProgress, Defect, AuditLog

# Configure connect_args for SQLite
connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(settings.DATABASE_URL, connect_args=connect_args, echo=False)

def get_session():
    with Session(engine) as session:
        yield session

def init_db():
    SQLModel.metadata.create_all(engine)
    
    with Session(engine) as session:
        # Check if database is already seeded
        if session.exec(select(User)).first() is not None:
            return
            
        print("Seeding database...")
        
        # 1. Create Bases
        base_mfc = Base(name="Mumbai Flying Club", code="MFC", location="Mumbai")
        base_baa = Base(name="Baramati Aviation", code="BAA", location="Baramati")
        session.add(base_mfc)
        session.add(base_baa)
        session.commit()
        session.refresh(base_mfc)
        session.refresh(base_baa)
        
        # 2. Create Users
        admin = User(full_name="Admin User", email="admin@airman.com", role="ADMIN", base_id=base_mfc.id)
        dispatcher = User(full_name="Dispatch Officer", email="dispatcher@airman.com", role="DISPATCHER", base_id=base_mfc.id)
        instructor = User(full_name="Capt. Rao", email="rao@airman.com", role="INSTRUCTOR", base_id=base_mfc.id)
        cfi = User(full_name="Chief Flying Instructor", email="cfi@airman.com", role="CFI", base_id=base_mfc.id)
        cadet = User(full_name="Arjun Menon", email="arjun@airman.com", role="CADET", base_id=base_mfc.id)
        maintenance = User(full_name="Maintenance Officer", email="maintenance@airman.com", role="MAINTENANCE_OFFICER", base_id=base_mfc.id)
        
        session.add_all([admin, dispatcher, instructor, cfi, cadet, maintenance])
        session.commit()
        session.refresh(admin)
        session.refresh(dispatcher)
        session.refresh(instructor)
        session.refresh(cfi)
        session.refresh(cadet)
        session.refresh(maintenance)

        # 3. Create Aircraft
        ac_abc = Aircraft(registration="VT-ABC", aircraft_type="Cessna 172", base_id=base_mfc.id, status="READY", tbo_remaining_hours=100.0)
        ac_sky = Aircraft(registration="VT-SKY", aircraft_type="Piper PA-28", base_id=base_mfc.id, status="GROUNDED", tbo_remaining_hours=45.5)
        ac_air = Aircraft(registration="VT-AIR", aircraft_type="Diamond DA40", base_id=base_mfc.id, status="READY", tbo_remaining_hours=120.0)
        
        session.add_all([ac_abc, ac_sky, ac_air])
        session.commit()
        session.refresh(ac_abc)
        session.refresh(ac_sky)
        session.refresh(ac_air)

        # 4. Create Sorties
        now = datetime.utcnow()
        
        # Sortie 1: SCHEDULED
        s1 = Sortie(
            sortie_number="SO-001",
            cadet_id=cadet.id,
            instructor_id=instructor.id,
            aircraft_id=ac_abc.id,
            base_id=base_mfc.id,
            lesson_type="Circuit & Landings",
            scheduled_start=now + timedelta(hours=2),
            scheduled_end=now + timedelta(hours=3),
            status="SCHEDULED",
            delay_minutes=0
        )
        # Sortie 2: RELEASED
        s2 = Sortie(
            sortie_number="SO-002",
            cadet_id=cadet.id,
            instructor_id=instructor.id,
            aircraft_id=ac_air.id,
            base_id=base_mfc.id,
            lesson_type="Cross Country",
            scheduled_start=now - timedelta(hours=1),
            scheduled_end=now + timedelta(hours=1),
            status="RELEASED",
            delay_minutes=15
        )
        # Sortie 3: LANDED (with Training Progress in SUBMITTED state)
        s3 = Sortie(
            sortie_number="SO-003",
            cadet_id=cadet.id,
            instructor_id=instructor.id,
            aircraft_id=ac_abc.id,
            base_id=base_mfc.id,
            lesson_type="Solo Flight",
            scheduled_start=now - timedelta(hours=4),
            scheduled_end=now - timedelta(hours=3),
            actual_start=now - timedelta(hours=4),
            actual_end=now - timedelta(hours=3),
            status="TRAINING_SUBMITTED",  # Needs to match the training progress state
            delay_minutes=0
        )
        # Sortie 4: TRAINING_APPROVED (ready to close)
        s4 = Sortie(
            sortie_number="SO-004",
            cadet_id=cadet.id,
            instructor_id=instructor.id,
            aircraft_id=ac_air.id,
            base_id=base_mfc.id,
            lesson_type="Instrument Rating",
            scheduled_start=now - timedelta(hours=6),
            scheduled_end=now - timedelta(hours=5),
            actual_start=now - timedelta(hours=6),
            actual_end=now - timedelta(hours=5),
            status="TRAINING_APPROVED",
            delay_minutes=0
        )
        # Sortie 5: AIRCRAFT_GROUNDED (Defect reported after landing)
        s5 = Sortie(
            sortie_number="SO-005",
            cadet_id=cadet.id,
            instructor_id=instructor.id,
            aircraft_id=ac_sky.id,
            base_id=base_mfc.id,
            lesson_type="Night Flying",
            scheduled_start=now - timedelta(hours=8),
            scheduled_end=now - timedelta(hours=7),
            actual_start=now - timedelta(hours=8),
            actual_end=now - timedelta(hours=7),
            status="AIRCRAFT_GROUNDED",
            delay_minutes=0
        )
        
        session.add_all([s1, s2, s3, s4, s5])
        session.commit()
        session.refresh(s1)
        session.refresh(s2)
        session.refresh(s3)
        session.refresh(s4)
        session.refresh(s5)

        # Update aircraft scheduled statuses where relevant
        ac_abc.status = "READY"
        ac_air.status = "READY"
        ac_sky.status = "GROUNDED"
        session.add_all([ac_abc, ac_air, ac_sky])
        session.commit()

        # 5. Create Training Progress
        tp3 = TrainingProgress(
            sortie_id=s3.id,
            cadet_id=cadet.id,
            instructor_id=instructor.id,
            lesson_type=s3.lesson_type,
            maneuver_score=4,
            communication_score=3,
            situational_awareness_score=4,
            remarks="Good handling, landing could be smoother",
            status="SUBMITTED",
            submitted_at=now - timedelta(hours=2)
        )
        
        tp4 = TrainingProgress(
            sortie_id=s4.id,
            cadet_id=cadet.id,
            instructor_id=instructor.id,
            lesson_type=s4.lesson_type,
            maneuver_score=5,
            communication_score=5,
            situational_awareness_score=5,
            remarks="Excellent flight navigation and situational awareness",
            status="APPROVED",
            submitted_at=now - timedelta(hours=4),
            approved_by=cfi.id,
            approved_at=now - timedelta(hours=3)
        )
        
        session.add_all([tp3, tp4])
        session.commit()

        # 6. Create Defects
        # Active defect on VT-SKY (SO-005)
        d_active = Defect(
            aircraft_id=ac_sky.id,
            sortie_id=s5.id,
            reported_by=maintenance.id,
            severity="HIGH",
            description="Left brake binding during taxi after landing.",
            status="ACTIVE",
            created_at=now - timedelta(hours=6)
        )
        # Resolved defect on VT-ABC
        d_resolved = Defect(
            aircraft_id=ac_abc.id,
            sortie_id=None,
            reported_by=maintenance.id,
            severity="LOW",
            description="Alternator light flickering slightly.",
            status="RESOLVED",
            created_at=now - timedelta(days=2)
        )
        session.add_all([d_active, d_resolved])
        session.commit()

        # 7. Create Audit Logs for Seed Actions
        audit_logs = [
            AuditLog(actor_id=dispatcher.id, action="SORTIE_CREATED", entity_type="SORTIE", entity_id=s1.id, new_value="SCHEDULED"),
            AuditLog(actor_id=dispatcher.id, action="SORTIE_CREATED", entity_type="SORTIE", entity_id=s2.id, new_value="SCHEDULED"),
            AuditLog(actor_id=dispatcher.id, action="SORTIE_RELEASED", entity_type="SORTIE", entity_id=s2.id, old_value="SCHEDULED", new_value="RELEASED"),
            AuditLog(actor_id=dispatcher.id, action="SORTIE_CREATED", entity_type="SORTIE", entity_id=s3.id, new_value="SCHEDULED"),
            AuditLog(actor_id=dispatcher.id, action="SORTIE_RELEASED", entity_type="SORTIE", entity_id=s3.id, old_value="SCHEDULED", new_value="RELEASED"),
            AuditLog(actor_id=dispatcher.id, action="SORTIE_AIRBORNE", entity_type="SORTIE", entity_id=s3.id, old_value="RELEASED", new_value="AIRBORNE"),
            AuditLog(actor_id=dispatcher.id, action="SORTIE_LANDED", entity_type="SORTIE", entity_id=s3.id, old_value="AIRBORNE", new_value="LANDED"),
            AuditLog(actor_id=instructor.id, action="TRAINING_SUBMITTED", entity_type="SORTIE", entity_id=s3.id, old_value="LANDED", new_value="TRAINING_SUBMITTED"),
            AuditLog(actor_id=dispatcher.id, action="SORTIE_CREATED", entity_type="SORTIE", entity_id=s4.id, new_value="SCHEDULED"),
            AuditLog(actor_id=dispatcher.id, action="SORTIE_RELEASED", entity_type="SORTIE", entity_id=s4.id, old_value="SCHEDULED", new_value="RELEASED"),
            AuditLog(actor_id=dispatcher.id, action="SORTIE_AIRBORNE", entity_type="SORTIE", entity_id=s4.id, old_value="RELEASED", new_value="AIRBORNE"),
            AuditLog(actor_id=dispatcher.id, action="SORTIE_LANDED", entity_type="SORTIE", entity_id=s4.id, old_value="AIRBORNE", new_value="LANDED"),
            AuditLog(actor_id=instructor.id, action="TRAINING_SUBMITTED", entity_type="SORTIE", entity_id=s4.id, old_value="LANDED", new_value="TRAINING_SUBMITTED"),
            AuditLog(actor_id=cfi.id, action="TRAINING_APPROVED", entity_type="SORTIE", entity_id=s4.id, old_value="TRAINING_SUBMITTED", new_value="TRAINING_APPROVED"),
            AuditLog(actor_id=dispatcher.id, action="SORTIE_CREATED", entity_type="SORTIE", entity_id=s5.id, new_value="SCHEDULED"),
            AuditLog(actor_id=dispatcher.id, action="SORTIE_RELEASED", entity_type="SORTIE", entity_id=s5.id, old_value="SCHEDULED", new_value="RELEASED"),
            AuditLog(actor_id=dispatcher.id, action="SORTIE_AIRBORNE", entity_type="SORTIE", entity_id=s5.id, old_value="RELEASED", new_value="AIRBORNE"),
            AuditLog(actor_id=dispatcher.id, action="SORTIE_LANDED", entity_type="SORTIE", entity_id=s5.id, old_value="AIRBORNE", new_value="LANDED"),
            AuditLog(actor_id=maintenance.id, action="AIRCRAFT_GROUNDED", entity_type="AIRCRAFT", entity_id=ac_sky.id, old_value="LANDED", new_value="GROUNDED"),
            AuditLog(actor_id=maintenance.id, action="DEFECT_CREATED", entity_type="DEFECT", entity_id=d_active.id, new_value="ACTIVE")
        ]
        
        session.add_all(audit_logs)
        session.commit()
        print("Database seeded successfully!")
