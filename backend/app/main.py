from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import IntegrityError

from app.config import settings
from app.database import SessionLocal
from app.routers import auth, users, firs, crime, victims, suspects, dashboard, reports, graph, chat

from app.models.user import User, UserRole
from app.core.security import get_password_hash
from app.core.logging import setup_logging, logger
from starlette.exceptions import HTTPException as StarletteHTTPException
from app.core.errors import (
    APIException,
    api_exception_handler,
    validation_exception_handler,
    sqlalchemy_integrity_handler,
    unhandled_exception_handler,
    http_exception_handler,
)

# Setup logging before FastAPI application initialization
setup_logging(log_level=settings.LOG_LEVEL)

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

# Register Custom Exception Handlers
app.add_exception_handler(APIException, api_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(IntegrityError, sqlalchemy_integrity_handler)
app.add_exception_handler(Exception, unhandled_exception_handler)
app.add_exception_handler(StarletteHTTPException, http_exception_handler)


from app.database_neo4j import neo4j_db

# Seed default users if they don't exist
def seed_database():
    db = SessionLocal()
    try:
        default_users = [
            {"username": "admin", "email": "admin@rakshak.gov", "password": "admin123", "role": UserRole.ADMIN.value},
            {"username": "investigator", "email": "investigator@rakshak.gov", "password": "investigator123", "role": UserRole.INVESTIGATOR.value},
            {"username": "analyst", "email": "analyst@rakshak.gov", "password": "analyst123", "role": UserRole.ANALYST.value},
            {"username": "supervisor", "email": "supervisor@rakshak.gov", "password": "supervisor123", "role": UserRole.SUPERVISOR.value},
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
        logger.info("Database seeding checked and completed successfully.")
    except Exception as e:
        logger.warning(f"Could not seed database (this is expected if tables are not migrated yet): {e}")
    finally:
        db.close()

@app.on_event("startup")
def on_startup():
    from app.database import Base, engine
    Base.metadata.create_all(bind=engine)
    seed_database()
    neo4j_db.connect()


@app.on_event("shutdown")
def on_shutdown():
    neo4j_db.close()


# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(users.router, prefix="/api/users", tags=["Users"])
app.include_router(firs.router, prefix="/api/firs", tags=["FIR Cases"])
app.include_router(crime.router, prefix="/api/crime", tags=["Crime Categories & Locations"])
app.include_router(victims.router, prefix="/api/victims", tags=["Victims"])
app.include_router(suspects.router, prefix="/api/suspects", tags=["Suspects"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["Dashboard Analytics"])
app.include_router(reports.router, prefix="/api/reports", tags=["Intelligence Reports"])
app.include_router(graph.router, prefix="/api/graph", tags=["Neo4j Graph Database"])
app.include_router(chat.router, prefix="/api/chat", tags=["CrimeVision AI Chatbot"])


# Backward compatibility routes for analytics frontend prefix
app.include_router(dashboard.router, prefix="/api/analytics", include_in_schema=False)
app.include_router(reports.router, prefix="/api/analytics/reports", include_in_schema=False)


@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "Rakshak AI API Platform",
        "documentation": "/docs"
    }

