import pytest
from datetime import datetime, timedelta
from app.models import District, PoliceStation, CrimeCategory, CrimeLocation, FIR, Suspect, Alert
from app.analytics.notifications import run_notification_checks

def get_token(client, email, password):
    response = client.post(
        "/api/auth/login",
        json={"username": email, "password": password}
    )
    return response.json()["access_token"]

@pytest.fixture
def auth_headers(client):
    admin_token = get_token(client, "admin_test@rakshak.gov", "adminpassword")
    return {"admin": {"Authorization": f"Bearer {admin_token}"}}

def test_alert_generation_and_api(client, db_session, auth_headers):
    # --- 1. Seed base entities ---
    dist = District(district_name="North District", state="Delhi")
    db_session.add(dist)
    db_session.commit()
    
    ps = PoliceStation(
        station_name="CP Station", 
        district_id=dist.district_id, 
        station_code="CPS-NOTIF-01", 
        latitude=28.6, 
        longitude=77.2
    )
    db_session.add(ps)
    
    cat1 = CrimeCategory(category_name="Theft", description="Theft incidents")
    cat2 = CrimeCategory(category_name="Assault", description="Assault incidents")
    db_session.add(cat1)
    db_session.add(cat2)
    db_session.commit()
    
    loc1 = CrimeLocation(
        address="Connaught Place A Block", 
        latitude=28.63, 
        longitude=77.22, 
        district_id=dist.district_id, 
        police_station_id=ps.station_id
    )
    loc2 = CrimeLocation(
        address="Connaught Place B Block", 
        latitude=28.631, 
        longitude=77.221, 
        district_id=dist.district_id, 
        police_station_id=ps.station_id
    )
    db_session.add(loc1)
    db_session.add(loc2)
    db_session.commit()

    # Get officer user from conftest seeded users
    from app.models import User
    officer = db_session.query(User).filter(User.role == "Officer").first()
    assert officer is not None

    now = datetime.utcnow()

    # --- 2. Add data for Crime Spike & High-Risk District ---
    # Create 3 FIRs in the last 15 days to trigger:
    # - Theft Spike: Theft count in last 30 days is 3, previous 30 days is 0 (Spike > 20%)
    # - High-Risk District: North District has 3 cases (>= 3 threshold)
    fir1 = FIR(
        fir_number="FIR-SPIKE-001",
        title="Theft case one",
        description="Stolen items",
        crime_datetime=now - timedelta(days=5),
        status="Active",
        priority="High",
        category_id=cat1.category_id,
        location_id=loc1.location_id,
        officer_id=officer.user_id,
        station_id=ps.station_id
    )
    fir2 = FIR(
        fir_number="FIR-SPIKE-002",
        title="Theft case two",
        description="Stolen wallet",
        crime_datetime=now - timedelta(days=10),
        status="Active",
        priority="Medium",
        category_id=cat1.category_id,
        location_id=loc2.location_id,
        officer_id=officer.user_id,
        station_id=ps.station_id
    )
    fir3 = FIR(
        fir_number="FIR-SPIKE-003",
        title="Theft case three",
        description="Shop burglary",
        crime_datetime=now - timedelta(days=15),
        status="Active",
        priority="High",
        category_id=cat1.category_id,
        location_id=loc1.location_id,
        officer_id=officer.user_id,
        station_id=ps.station_id
    )
    db_session.add_all([fir1, fir2, fir3])
    db_session.commit()

    # --- 3. Add data for Repeat Offender ---
    # Insert suspects with matching name Vikram Aditya across two different FIRs
    susp1 = Suspect(
        fir_id=fir1.fir_id,
        name="Vikram Aditya",
        alias="Vik",
        gender="Male",
        age=30,
        criminal_history="No history",
        wanted_status="Wanted"
    )
    susp2 = Suspect(
        fir_id=fir2.fir_id,
        name="Vikram Aditya",
        alias="Vik",
        gender="Male",
        age=30,
        criminal_history="No history",
        wanted_status="Wanted"
    )
    db_session.add_all([susp1, susp2])
    db_session.commit()

    # --- 4. Run Alert Generation Engine ---
    new_alerts = run_notification_checks(db_session)
    assert len(new_alerts) > 0

    # Verify that Alerts were written to the DB
    alerts_in_db = db_session.query(Alert).filter(Alert.is_active == True).all()
    alert_types = [a.type for a in alerts_in_db]
    
    assert "Crime Spike" in alert_types
    assert "High-Risk District" in alert_types
    assert "Repeat Offender" in alert_types
    # Emerging Cluster is also checked because we have multiple Theft cases close by
    assert "Emerging Crime Cluster" in alert_types

    # --- 5. Test REST API Endpoints ---
    # GET list
    response = client.get("/api/dashboard/notifications", headers=auth_headers["admin"])
    assert response.status_code == 200
    alerts_list = response.json()
    assert len(alerts_list) >= 3
    
    # Mark specific alert as read
    target_alert_id = alerts_list[0]["id"]
    response = client.put(f"/api/dashboard/notifications/{target_alert_id}/read", headers=auth_headers["admin"])
    assert response.status_code == 200
    assert response.json()["is_read"] == True

    # Mark all read
    response = client.put("/api/dashboard/notifications/read-all", headers=auth_headers["admin"])
    assert response.status_code == 200
    assert response.json()["status"] == "success"
    
    # Clear all (soft delete)
    response = client.delete("/api/dashboard/notifications/clear", headers=auth_headers["admin"])
    assert response.status_code == 200
    assert response.json()["status"] == "success"

    # Verify that GET now returns empty active list
    response = client.get("/api/dashboard/notifications", headers=auth_headers["admin"])
    assert response.status_code == 200
    assert len(response.json()) == 0
