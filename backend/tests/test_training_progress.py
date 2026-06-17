import pytest
from app.db.models import Sortie, TrainingProgress, Aircraft, Defect

def test_training_progress_and_defects_lifecycle(client, dispatcher_headers, instructor_headers, cadet_headers, cfi_headers, maintenance_headers, session):
    # Setup: Move sortie 1 from SCHEDULED -> RELEASED -> AIRBORNE -> LANDED
    client.patch("/api/v1/sorties/1/release", headers=dispatcher_headers)
    client.patch("/api/v1/sorties/1/airborne", headers=dispatcher_headers)
    client.patch("/api/v1/sorties/1/landed", headers=dispatcher_headers)
    
    # Check that aircraft is in LANDED status
    ac = session.get(Aircraft, 1)
    assert ac.status == "LANDED"
    
    # Rule 6: Cadet cannot submit training progress
    tp_payload = {
        "sortie_id": 1,
        "cadet_id": 5,
        "instructor_id": 3,
        "lesson_type": "Circuit Flight",
        "maneuver_score": 4,
        "communication_score": 4,
        "situational_awareness_score": 4,
        "remarks": "Good flight"
    }
    response = client.post("/api/v1/training-progress", json=tp_payload, headers=cadet_headers)
    assert response.status_code == 403
    
    # Rule 5: Instructor can submit training progress
    response = client.post("/api/v1/training-progress", json=tp_payload, headers=instructor_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "SUBMITTED"
    progress_id = data["id"]
    
    # Check that sortie status is now TRAINING_SUBMITTED
    sortie = session.get(Sortie, 1)
    assert sortie.status == "TRAINING_SUBMITTED"
    
    # Rule 8: Sortie cannot close before CFI approval
    response = client.patch("/api/v1/sorties/1/close", headers=dispatcher_headers)
    assert response.status_code == 400
    assert "cannot close before CFI approval" in response.json()["detail"]
    
    # Rule 7: CFI can approve training progress
    response = client.patch(f"/api/v1/training-progress/{progress_id}/approve", headers=cfi_headers)
    assert response.status_code == 200
    assert response.json()["status"] == "APPROVED"
    
    # Check that sortie status is now TRAINING_APPROVED
    sortie = session.get(Sortie, 1)
    assert sortie.status == "TRAINING_APPROVED"
    
    # Now, let's test Rule 9: Aircraft becomes grounded when defect is reported
    # We report a defect on the aircraft (id=1) for this sortie (id=1)
    defect_payload = {
        "aircraft_id": 1,
        "sortie_id": 1,
        "severity": "CRITICAL",
        "description": "Right engine magneto failure during run-up after landing."
    }
    response = client.post("/api/v1/defects", json=defect_payload, headers=maintenance_headers)
    assert response.status_code == 200
    defect_id = response.json()["id"]
    
    # Aircraft status becomes GROUNDED
    ac_refreshed = session.get(Aircraft, 1)
    assert ac_refreshed.status == "GROUNDED"
    
    # Sortie status becomes AIRCRAFT_GROUNDED
    sortie_refreshed = session.get(Sortie, 1)
    assert sortie_refreshed.status == "AIRCRAFT_GROUNDED"
    
    # Let's verify that we cannot close the sortie now because it is grounded
    response = client.patch("/api/v1/sorties/1/close", headers=dispatcher_headers)
    assert response.status_code == 400
    assert "blocked due to grounded aircraft" in response.json()["detail"]
    
    # Let's resolve the defect
    response = client.patch(f"/api/v1/defects/{defect_id}/resolve", headers=maintenance_headers)
    assert response.status_code == 200
    
    # Aircraft becomes READY
    ac_resolved = session.get(Aircraft, 1)
    assert ac_resolved.status == "READY"
    
    # Sortie is restored back to its pre-defect approved status (TRAINING_APPROVED)
    sortie_resolved = session.get(Sortie, 1)
    assert sortie_resolved.status == "TRAINING_APPROVED"
    
    # Sortie can now be closed
    response = client.patch("/api/v1/sorties/1/close", headers=dispatcher_headers)
    assert response.status_code == 200
    assert response.json()["status"] == "CLOSED"
