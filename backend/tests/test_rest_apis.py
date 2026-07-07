import pytest
from datetime import datetime
from app.models.user import UserRole
from app.models import CrimeCategory, CrimeLocation, FIR


def get_token(client, email, password):
    response = client.post(
        "/api/auth/login",
        json={"username": email, "password": password}
    )
    return response.json()["access_token"]

@pytest.fixture
def auth_headers(client):
    admin_token = get_token(client, "admin_test@rakshak.gov", "adminpassword")
    officer_token = get_token(client, "supervisor_test@rakshak.gov", "supervisorpassword")
    analyst_token = get_token(client, "analyst_test@rakshak.gov", "analystpassword")
    
    return {
        "admin": {"Authorization": f"Bearer {admin_token}"},
        "officer": {"Authorization": f"Bearer {officer_token}"},
        "analyst": {"Authorization": f"Bearer {analyst_token}"}
    }

# ----------------- TEST CRIME CATEGORIES & LOCATIONS -----------------

def test_crime_crud(client, db_session, auth_headers):
    # Create category (Officer)
    response = client.post(
        "/api/crime/categories",
        json={"category_name": "Terrorism", "description": "Terror threats"},
        headers=auth_headers["officer"]
    )
    assert response.status_code == 201
    cat_id = response.json()["category_id"]

    # List categories
    response = client.get("/api/crime/categories", headers=auth_headers["analyst"])
    assert response.status_code == 200
    assert any(c["category_name"] == "Terrorism" for c in response.json())

    # Create location
    # Note: district_id=1, police_station_id=1 are not present yet. Let's create dummy ones first, or since db_session in conftest creates tables from scratch, let's look at what tables/records we can add.
    # Wait, in conftest.py, we only seed users. We should add district and police station to conftest db or seed them in this test. Let's seed them.
    from app.models import District, PoliceStation
    dist = District(district_name="North", state="Delhi")
    db_session.add(dist)
    db_session.commit()
    
    ps = PoliceStation(station_name="CP Station", district_id=dist.district_id, station_code="CPS-001", latitude=28.6, longitude=77.2)
    db_session.add(ps)
    db_session.commit()

    response = client.post(
        "/api/crime/locations",
        json={
            "address": "Connaught Place Block A",
            "latitude": 28.63,
            "longitude": 77.22,
            "district_id": dist.district_id,
            "police_station_id": ps.station_id
        },
        headers=auth_headers["officer"]
    )
    assert response.status_code == 201
    loc_id = response.json()["location_id"]

    # List locations
    response = client.get("/api/crime/locations", headers=auth_headers["analyst"])
    assert response.status_code == 200
    assert len(response.json()) >= 1

# ----------------- TEST FIR CRUD -----------------

def test_fir_crud(client, db_session, auth_headers):
    from app.models import District, PoliceStation, User
    dist = District(district_name="North", state="Delhi")
    db_session.add(dist)
    db_session.commit()
    
    ps = PoliceStation(station_name="CP Station", district_id=dist.district_id, station_code="CPS-002", latitude=28.6, longitude=77.2)
    db_session.add(ps)
    
    cat = CrimeCategory(category_name="Cyber Threat", description="Phishing scams")
    db_session.add(cat)
    db_session.commit()
    
    loc = CrimeLocation(address="CP", latitude=28.6, longitude=77.2, district_id=dist.district_id, police_station_id=ps.station_id)
    db_session.add(loc)
    db_session.commit()

    officer_user = db_session.query(User).filter(User.email == "supervisor_test@rakshak.gov").first()

    # Create FIR
    response = client.post(
        "/api/firs/",
        json={
            "fir_number": "FIR-2026-9999",
            "title": "Major Online phishing leak",
            "description": "Scam targets bank users.",
            "crime_datetime": "2026-07-01T10:00:00",
            "status": "Active",
            "priority": "High",
            "category_id": cat.category_id,
            "location_id": loc.location_id,
            "officer_id": officer_user.user_id,
            "station_id": ps.station_id
        },
        headers=auth_headers["officer"]
    )
    assert response.status_code == 201
    fir_id = response.json()["fir_id"]

    # Read FIR
    response = client.get(f"/api/firs/{fir_id}", headers=auth_headers["analyst"])
    assert response.status_code == 200
    assert response.json()["fir_number"] == "FIR-2026-9999"

    # Update FIR status
    response = client.put(
        f"/api/firs/{fir_id}",
        json={"status": "Closed"},
        headers=auth_headers["officer"]
    )
    assert response.status_code == 200
    assert response.json()["status"] == "Closed"

    # Delete FIR (Admin only)
    response = client.delete(f"/api/firs/{fir_id}", headers=auth_headers["admin"])
    assert response.status_code == 204

    # Verify deleted
    response = client.get(f"/api/firs/{fir_id}", headers=auth_headers["analyst"])
    assert response.status_code == 404

# ----------------- TEST VICTIMS & SUSPECTS CRUD -----------------

def test_victims_and_suspects(client, db_session, auth_headers):
    from app.models import District, PoliceStation, User
    dist = District(district_name="North", state="Delhi")
    db_session.add(dist)
    db_session.commit()
    
    ps = PoliceStation(station_name="CP Station", district_id=dist.district_id, station_code="CPS-003", latitude=28.6, longitude=77.2)
    db_session.add(ps)
    
    cat = CrimeCategory(category_name="Assault Threat", description="Threat of assault")
    db_session.add(cat)
    db_session.commit()
    
    loc = CrimeLocation(address="CP", latitude=28.6, longitude=77.2, district_id=dist.district_id, police_station_id=ps.station_id)
    db_session.add(loc)
    db_session.commit()

    officer_user = db_session.query(User).filter(User.email == "supervisor_test@rakshak.gov").first()

    fir = FIR(
        fir_number="FIR-2026-8888",
        title="Physical attack threat",
        crime_datetime=datetime.utcnow(),
        status="Active",
        priority="Medium",
        category_id=cat.category_id,
        location_id=loc.location_id,
        officer_id=officer_user.user_id,
        station_id=ps.station_id
    )

    db_session.add(fir)
    db_session.commit()

    # Add Victim
    response = client.post(
        "/api/victims/",
        json={
            "fir_id": fir.fir_id,
            "name": "Jane Doe",
            "gender": "Female",
            "age": 28,
            "phone": "+91 9999911111"
        },
        headers=auth_headers["officer"]
    )
    assert response.status_code == 201
    victim_id = response.json()["victim_id"]

    # List Victims
    response = client.get(f"/api/victims/?fir_id={fir.fir_id}", headers=auth_headers["analyst"])
    assert response.status_code == 200
    assert len(response.json()) == 1

    # Add Suspect
    response = client.post(
        "/api/suspects/",
        json={
            "fir_id": fir.fir_id,
            "name": "John BadGuy",
            "wanted_status": "Wanted",
            "age": 35
        },
        headers=auth_headers["officer"]
    )
    assert response.status_code == 201
    suspect_id = response.json()["suspect_id"]

    # List Suspects
    response = client.get(f"/api/suspects/?fir_id={fir.fir_id}", headers=auth_headers["analyst"])
    assert response.status_code == 200
    assert len(response.json()) == 1

# ----------------- TEST DASHBOARD STATS -----------------

def test_dashboard_stats(client, db_session, auth_headers):
    # Request dashboard stats
    response = client.get("/api/dashboard/stats", headers=auth_headers["analyst"])
    assert response.status_code == 200
    assert "stats" in response.json()
    assert "totalIncidents" in response.json()["stats"]

    # Request dashboard crime types
    response = client.get("/api/dashboard/crime-types", headers=auth_headers["analyst"])
    assert response.status_code == 200
    assert len(response.json()) >= 1

    # Request crime trends
    response = client.get("/api/dashboard/crime-trends", headers=auth_headers["analyst"])
    assert response.status_code == 200
    assert len(response.json()) >= 1

    # Request hotspots
    response = client.get("/api/dashboard/hotspots", headers=auth_headers["analyst"])
    assert response.status_code == 200

# ----------------- TEST REPORTS & APPROVAL -----------------

def test_reports_crud(client, db_session, auth_headers):
    # Create report (Analyst)
    response = client.post(
        "/api/reports/",
        json={
            "title": "Delhi Gang Investigation Analysis",
            "description": "Geospatial syndicate intelligence mapping report.",
            "classification": "Secret"
        },
        headers=auth_headers["analyst"]
    )
    assert response.status_code == 201
    report_id = response.json()["report_id"]

    # View report
    response = client.get(f"/api/reports/{report_id}", headers=auth_headers["officer"])
    assert response.status_code == 200
    assert response.json()["status"] == "Pending Review"

    # Approve report (Officer)
    response = client.post(
        f"/api/reports/{report_id}/approve",
        headers=auth_headers["officer"]
    )
    assert response.status_code == 200
    assert "approved successfully" in response.json()["message"]

    # Verify Approved status
    response = client.get(f"/api/reports/{report_id}", headers=auth_headers["analyst"])
    assert response.status_code == 200
    assert response.json()["status"] == "Approved"
