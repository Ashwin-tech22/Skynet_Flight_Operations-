import pytest
from sqlmodel import select
from app.db.models import Sortie, AuditLog, Aircraft

def test_dispatcher_can_release_sortie(client, dispatcher_headers, session):
    # Rule 1: Dispatcher can release scheduled sortie (SO-TST1 has status SCHEDULED)
    response = client.patch("/api/v1/sorties/1/release", headers=dispatcher_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "RELEASED"
    
    # Verify DB update
    db_sortie = session.get(Sortie, 1)
    assert db_sortie.status == "RELEASED"
    
    # Rule 10: Audit log is created for sortie release
    audit = session.exec(select(AuditLog).where(AuditLog.action == "SORTIE_RELEASED", AuditLog.entity_id == 1)).first()
    assert audit is not None
    assert audit.old_value == "SCHEDULED"
    assert audit.new_value == "RELEASED"
    assert audit.actor_id == 2  # Dispatcher ID

def test_cannot_mark_scheduled_sortie_airborne_directly(client, dispatcher_headers):
    # Rule 3: Cannot mark scheduled sortie airborne directly (SCHEDULED -> AIRBORNE is invalid)
    # SO-TST1 starts as SCHEDULED
    response = client.patch("/api/v1/sorties/1/airborne", headers=dispatcher_headers)
    assert response.status_code == 400
    assert "Invalid transition" in response.json()["detail"]

def test_grounded_aircraft_cannot_be_released(client, dispatcher_headers, session):
    # Rule 4: Grounded aircraft cannot be released.
    # Create a new scheduled sortie using the grounded aircraft VT-GRD (id=2)
    s_grd = Sortie(
        id=2,
        sortie_number="SO-TST2",
        cadet_id=5,
        instructor_id=3,
        aircraft_id=2,  # Grounded aircraft
        base_id=1,
        lesson_type="Test Grounded",
        scheduled_start=pytest.datetime_now,
        scheduled_end=pytest.datetime_now,
        status="SCHEDULED"
    )
    session.add(s_grd)
    session.commit()
    
    response = client.patch("/api/v1/sorties/2/release", headers=dispatcher_headers)
    assert response.status_code == 400
    assert "is GROUNDED" in response.json()["detail"]
