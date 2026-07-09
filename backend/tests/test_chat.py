import pytest
import json

def get_token(client, email, password):
    response = client.post(
        "/api/auth/login",
        json={"username": email, "password": password}
    )
    return response.json()["access_token"]

def test_chat_stream_endpoint(client, db_session):
    """
    Test that the /api/chat/stream endpoint correctly returns a
    Server-Sent Events (SSE) stream, and that it contains RAG-grounded
    context data and tokens.
    """
    from datetime import datetime
    from app.models.district import District
    from app.models.police_station import PoliceStation
    from app.models.crime_category import CrimeCategory
    from app.models.crime_location import CrimeLocation
    from app.models.fir import FIR
    from app.models.user import User

    # 1. User
    user = db_session.query(User).first()
    assert user is not None

    # 2. CrimeCategory
    cat = CrimeCategory(category_name="Narcotics", description="Illegal substances")
    db_session.add(cat)
    db_session.commit()

    # 3. District
    dist = District(district_name="Test District", state="Test State")
    db_session.add(dist)
    db_session.commit()

    # 4. PoliceStation
    station = PoliceStation(
        station_name="Test Station",
        district_id=dist.district_id,
        station_code="PS-TEST",
        latitude=28.6,
        longitude=77.2
    )
    db_session.add(station)
    db_session.commit()

    # 5. CrimeLocation
    loc = CrimeLocation(
        address="Test Sector Road",
        district_id=dist.district_id,
        police_station_id=station.station_id,
        latitude=28.6,
        longitude=77.2
    )
    db_session.add(loc)
    db_session.commit()

    # 6. FIR
    fir = FIR(
        fir_number="FIR-2026-0001",
        title="Drug distribution ring bust",
        crime_datetime=datetime.now(),
        description="Test case regarding drug distribution",
        status="Open",
        priority="High",
        category_id=cat.category_id,
        location_id=loc.location_id,
        officer_id=user.user_id,
        station_id=station.station_id
    )
    db_session.add(fir)
    db_session.commit()

    token = get_token(client, "admin_test@rakshak.gov", "adminpassword")
    headers = {"Authorization": f"Bearer {token}"}
    
    # Query with a specific FIR number to test RAG resolution
    response = client.post(
        "/api/chat/stream",
        json={"message": "Check status of FIR-2026-0001", "session_id": "test-session-123"},
        headers=headers
    )
    
    assert response.status_code == 200
    assert "text/event-stream" in response.headers["content-type"]
    
    # Parse SSE stream output
    events = []
    for line in response.iter_lines():
        if not line:
            continue
        line_str = line.decode("utf-8").strip() if isinstance(line, bytes) else line.strip()
        if line_str.startswith("data: "):
            try:
                payload = json.loads(line_str[6:])
                events.append(payload)
            except Exception:
                pass
                
    # Verify we got tokens
    token_events = [ev for ev in events if ev["type"] == "token"]
    assert len(token_events) > 0
    
    # Verify we got a final "done" event containing RAG fields
    done_events = [ev for ev in events if ev["type"] == "done"]
    assert len(done_events) == 1
    
    done_payload = done_events[0]
    assert "suggested_follow_ups" in done_payload
    assert len(done_payload["suggested_follow_ups"]) == 3
    assert "referenced_entity" in done_payload
    assert done_payload["referenced_entity"]["type"] == "fir"
