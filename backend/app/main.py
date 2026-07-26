from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import IntegrityError
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import settings
from app.database import SessionLocal
from app.routers import (
    auth,
    users,
    firs,
    crime,
    victims,
    suspects,
    dashboard,
    reports,
    graph,
    chat,
)
from app.models.user import User, UserRole
from app.core.security import get_password_hash
from app.core.logging import setup_logging, logger
from app.core.errors import (
    APIException,
    api_exception_handler,
    validation_exception_handler,
    sqlalchemy_integrity_handler,
    unhandled_exception_handler,
    http_exception_handler,
)
from app.database_neo4j import neo4j_db

# ---------------------------------------------------------------------
# Setup Logging
# ---------------------------------------------------------------------

setup_logging(log_level=settings.LOG_LEVEL)

# ---------------------------------------------------------------------
# FastAPI App
# ---------------------------------------------------------------------

app = FastAPI(
    title="Rakshak AI - Crime Analytics & Visualization Platform API",
    description="Production-ready FastAPI backend with role-based access control, JWT authentication, PostgreSQL and Neo4j integration.",
    version="1.0.0",
)

# ---------------------------------------------------------------------
# CORS Configuration
# ---------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https?://.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------
# Exception Handlers
# ---------------------------------------------------------------------

app.add_exception_handler(APIException, api_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(IntegrityError, sqlalchemy_integrity_handler)
app.add_exception_handler(Exception, unhandled_exception_handler)
app.add_exception_handler(StarletteHTTPException, http_exception_handler)

# ---------------------------------------------------------------------
# Seed Default Users
# ---------------------------------------------------------------------

def seed_database():
    db = SessionLocal()

    try:
        default_users = [
            {
                "full_name": "admin",
                "email": "admin@rakshak.gov",
                "password": "admin123",
                "role": UserRole.ADMIN.value,
            },
            {
                "full_name": "investigator",
                "email": "investigator@rakshak.gov",
                "password": "investigator123",
                "role": UserRole.INVESTIGATOR.value,
            },
            {
                "full_name": "analyst",
                "email": "analyst@rakshak.gov",
                "password": "analyst123",
                "role": UserRole.ANALYST.value,
            },
            {
                "full_name": "supervisor",
                "email": "supervisor@rakshak.gov",
                "password": "supervisor123",
                "role": UserRole.SUPERVISOR.value,
            },
        ]

        for user_data in default_users:

            existing_user = (
                db.query(User)
                .filter(User.email == user_data["email"])
                .first()
            )

            if not existing_user:
                db.add(
                    User(
                        full_name=user_data["full_name"],
                        email=user_data["email"],
                        password_hash=get_password_hash(user_data["password"]),
                        role=user_data["role"],
                        is_active=True,
                    )
                )

        db.commit()
        logger.info("Database seeded successfully.")

    except Exception as e:
        logger.warning(f"Database seed skipped: {e}")

    finally:
        db.close()

# ---------------------------------------------------------------------
# Startup
# ---------------------------------------------------------------------

@app.on_event("startup")
def startup():

    from app.database import Base, engine

    Base.metadata.create_all(bind=engine)

    seed_database()

    neo4j_db.connect()

    logger.info("Rakshak AI Backend Started Successfully.")

# ---------------------------------------------------------------------
# Shutdown
# ---------------------------------------------------------------------

@app.on_event("shutdown")
def shutdown():

    neo4j_db.close()

    logger.info("Rakshak AI Backend Stopped.")

# ---------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------

app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])

app.include_router(users.router, prefix="/api/users", tags=["Users"])

app.include_router(firs.router, prefix="/api/firs", tags=["FIR Cases"])

app.include_router(crime.router, prefix="/api/crime", tags=["Crime"])

app.include_router(victims.router, prefix="/api/victims", tags=["Victims"])

app.include_router(suspects.router, prefix="/api/suspects", tags=["Suspects"])

app.include_router(
    dashboard.router,
    prefix="/api/dashboard",
    tags=["Dashboard"],
)

app.include_router(
    reports.router,
    prefix="/api/reports",
    tags=["Reports"],
)

app.include_router(
    graph.router,
    prefix="/api/graph",
    tags=["Neo4j Graph"],
)

app.include_router(
    chat.router,
    prefix="/api/chat",
    tags=["AI Chatbot"],
)

# ---------------------------------------------------------------------
# Backward Compatibility
# ---------------------------------------------------------------------

app.include_router(
    dashboard.router,
    prefix="/api/analytics",
    include_in_schema=False,
)

app.include_router(
    reports.router,
    prefix="/api/analytics/reports",
    include_in_schema=False,
)

# ---------------------------------------------------------------------
# Health Check
# ---------------------------------------------------------------------

@app.get("/")
def root():
    return {
        "status": "online",
        "service": "Rakshak AI API Platform",
        "documentation": "/docs",
    }