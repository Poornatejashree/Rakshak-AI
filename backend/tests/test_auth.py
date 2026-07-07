import pytest

def test_login_success(client):
    # Log in using email
    response = client.post(
        "/api/auth/login",
        json={"username": "admin_test@rakshak.gov", "password": "adminpassword"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["username"] == "admin_test@rakshak.gov"
    assert data["role"] == "Admin"

def test_login_invalid_password(client):
    response = client.post(
        "/api/auth/login",
        json={"username": "admin_test@rakshak.gov", "password": "wrongpassword"}
    )
    assert response.status_code == 401
    assert "Incorrect email or password" in response.json()["error"]["message"]

def test_login_user_not_found(client):
    response = client.post(
        "/api/auth/login",
        json={"username": "does_not_exist@rakshak.gov", "password": "somepassword"}
    )
    assert response.status_code == 401

def test_get_me_success(client):
    # Login to get token
    login_response = client.post(
        "/api/auth/login",
        json={"username": "admin_test@rakshak.gov", "password": "adminpassword"}
    )
    token = login_response.json()["access_token"]
    
    # Access /me with token
    headers = {"Authorization": f"Bearer {token}"}
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["full_name"] == "Admin Test User"
    assert data["email"] == "admin_test@rakshak.gov"
    assert data["role"] == "Admin"

def test_get_me_unauthorized(client):
    response = client.get("/api/auth/me")
    assert response.status_code == 401
    # Check custom error structure
    assert response.json()["success"] is False
    assert response.json()["error"]["code"] == "UNAUTHORIZED"

