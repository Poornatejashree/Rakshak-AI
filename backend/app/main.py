from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base, SessionLocal
from app.routers import auth, analytics
from app.models.user import User
from app.core.security import get_password_hash

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Rakshak AI - Crime Analytics & Visualization Platform API",
    description="Production-ready FastAPI backend with role-based access control, JWT, and dummy analytics engines.",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Seed default users if they don't exist
def seed_database():
    db = SessionLocal()
    try:
        default_users = [
            {"username": "admin", "email": "admin@rakshak.gov", "password": "admin123", "role": "Admin"},
            {"username": "investigator", "email": "investigator@rakshak.gov", "password": "investigator123", "role": "Investigator"},
            {"username": "analyst", "email": "analyst@rakshak.gov", "password": "analyst123", "role": "Analyst"},
            {"username": "supervisor", "email": "supervisor@rakshak.gov", "password": "supervisor123", "role": "Supervisor"},
        ]
        
        for user_data in default_users:
            exists = db.query(User).filter(User.username == user_data["username"]).first()
            if not exists:
                user = User(
                    username=user_data["username"],
                    email=user_data["email"],
                    hashed_password=get_password_hash(user_data["password"]),
                    role=user_data["role"],
                    is_active=True
                )
                db.add(user)
        db.commit()
    except Exception as e:
        print(f"Error seeding database: {e}")
    finally:
        db.close()

seed_database()

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])

@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "Rakshak AI API Platform",
        "documentation": "/docs"
    }
