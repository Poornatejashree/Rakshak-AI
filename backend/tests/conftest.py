import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database import Base, get_db
from app.main import app
from app.core.security import get_password_hash
from app.models.user import User, UserRole

import os

# SQLite file-based database for testing (ensures connection consistency across client threads)
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="function")
def db_session():
    # Create the database tables
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    
    # Seed a default admin, officer, and analyst user for testing
    admin_user = User(
        full_name="Admin Test User",
        email="admin_test@rakshak.gov",
        password_hash=get_password_hash("adminpassword"),
        role=UserRole.ADMIN.value,
        is_active=True
    )
    supervisor_user = User(
        full_name="Officer Test User",
        email="supervisor_test@rakshak.gov",
        password_hash=get_password_hash("supervisorpassword"),
        role=UserRole.OFFICER.value,
        is_active=True
    )
    analyst_user = User(
        full_name="Analyst Test User",
        email="analyst_test@rakshak.gov",
        password_hash=get_password_hash("analystpassword"),
        role=UserRole.ANALYST.value,
        is_active=True
    )

    
    db.add(admin_user)
    db.add(supervisor_user)
    db.add(analyst_user)
    db.commit()
    
    try:
        yield db
    finally:
        db.close()
        # Drop the database tables
        Base.metadata.drop_all(bind=engine)
        # Delete file if exists
        if os.path.exists("./test.db"):
            try:
                os.remove("./test.db")
            except Exception:
                pass


@pytest.fixture(scope="function")
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass
            
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
