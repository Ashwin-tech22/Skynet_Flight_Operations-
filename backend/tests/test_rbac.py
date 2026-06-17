import pytest

def test_cadet_cannot_release_sortie(client, cadet_headers):
    # Rule 2: Cadet cannot release sortie (SO-TST1 has status SCHEDULED)
    response = client.patch("/api/v1/sorties/1/release", headers=cadet_headers)
    assert response.status_code == 403
    assert "Operation not permitted" in response.json()["detail"]

def test_maintenance_officer_can_ground_aircraft(client, maintenance_headers, session):
    # Maintenance officer can ground aircraft
    response = client.patch("/api/v1/aircraft/1/ground", headers=maintenance_headers)
    assert response.status_code == 200
    assert response.json()["status"] == "GROUNDED"
