import pytest
from app.models.user import UserRole

def get_token(client, email, password):
    response = client.post(
        "/api/auth/login",
        json={"username": email, "password": password}
    )
    return response.json()["access_token"]

def test_admin_can_create_user(client):
    admin_token = get_token(client, "admin_test@rakshak.gov", "adminpassword")
    headers = {"Authorization": f"Bearer {admin_token}"}
    
    # Admin creates analyst2
    response = client.post(
        "/api/users/",
        json={
            "full_name": "Analyst Two",
            "email": "analyst2@rakshak.gov",
            "password": "analyst2password",
            "role": "Analyst"
        },
        headers=headers
    )
    assert response.status_code == 201
    data = response.json()
    assert data["full_name"] == "Analyst Two"
    assert data["role"] == "Analyst"

def test_analyst_cannot_create_user(client):
    analyst_token = get_token(client, "analyst_test@rakshak.gov", "analystpassword")
    headers = {"Authorization": f"Bearer {analyst_token}"}
    
    response = client.post(
        "/api/users/",
        json={
            "full_name": "Analyst Three",
            "email": "analyst3@rakshak.gov",
            "password": "analyst3password",
            "role": "Analyst"
        },
        headers=headers
    )
    assert response.status_code == 403
    assert response.json()["success"] is False
    assert response.json()["error"]["code"] == "FORBIDDEN"

def test_officer_cannot_create_user(client):
    officer_token = get_token(client, "supervisor_test@rakshak.gov", "supervisorpassword")
    headers = {"Authorization": f"Bearer {officer_token}"}
    
    response = client.post(
        "/api/users/",
        json={
            "full_name": "Analyst Three",
            "email": "analyst3@rakshak.gov",
            "password": "analyst3password",
            "role": "Analyst"
        },
        headers=headers
    )
    assert response.status_code == 403

def test_admin_and_officer_can_list_users(client):
    admin_token = get_token(client, "admin_test@rakshak.gov", "adminpassword")
    officer_token = get_token(client, "supervisor_test@rakshak.gov", "supervisorpassword")
    
    # Admin listing
    response = client.get("/api/users/", headers={"Authorization": f"Bearer {admin_token}"})
    assert response.status_code == 200
    assert len(response.json()) >= 3

    # Officer listing
    response = client.get("/api/users/", headers={"Authorization": f"Bearer {officer_token}"})
    assert response.status_code == 200

def test_analyst_cannot_list_users(client):
    analyst_token = get_token(client, "analyst_test@rakshak.gov", "analystpassword")
    
    response = client.get("/api/users/", headers={"Authorization": f"Bearer {analyst_token}"})
    assert response.status_code == 403

def test_user_can_view_own_profile(client):
    analyst_token = get_token(client, "analyst_test@rakshak.gov", "analystpassword")
    
    # First get own details
    me_resp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {analyst_token}"})
    my_id = me_resp.json()["user_id"]
    
    # Fetch by ID
    response = client.get(f"/api/users/{my_id}", headers={"Authorization": f"Bearer {analyst_token}"})
    assert response.status_code == 200
    assert response.json()["full_name"] == "Analyst Test User"

def test_analyst_cannot_view_other_profile(client):
    analyst_token = get_token(client, "analyst_test@rakshak.gov", "analystpassword")
    admin_token = get_token(client, "admin_test@rakshak.gov", "adminpassword")
    
    # Get Admin's user ID
    admin_me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {admin_token}"})
    admin_id = admin_me.json()["user_id"]
    
    # Analyst tries to view Admin profile
    response = client.get(f"/api/users/{admin_id}", headers={"Authorization": f"Bearer {analyst_token}"})
    assert response.status_code == 403

def test_report_approval_rbac(client):
    officer_token = get_token(client, "supervisor_test@rakshak.gov", "supervisorpassword")
    analyst_token = get_token(client, "analyst_test@rakshak.gov", "analystpassword")
    
    # Analyst creates a report first
    response = client.post(
        "/api/reports/",
        json={
            "title": "Delhi Gang Investigation Analysis",
            "description": "Geospatial mapping report.",
            "classification": "Secret"
        },
        headers={"Authorization": f"Bearer {analyst_token}"}
    )
    assert response.status_code == 201
    report_id = response.json()["report_id"]

    # Officer approves a report (Allowed)
    response = client.post(
        f"/api/reports/{report_id}/approve",
        headers={"Authorization": f"Bearer {officer_token}"}
    )
    assert response.status_code == 200
    assert "approved" in response.json()["message"]

    # Analyst approves a report (Forbidden)
    response = client.post(
        f"/api/reports/{report_id}/approve",
        headers={"Authorization": f"Bearer {analyst_token}"}
    )
    assert response.status_code == 403


