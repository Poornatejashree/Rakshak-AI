import enum
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class UserRole(str, enum.Enum):
    ADMIN = "Admin"
    OFFICER = "Officer"
    ANALYST = "Analyst"
    INVESTIGATOR = "Investigator"
    SUPERVISOR = "Supervisor"

class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False, default=UserRole.ANALYST.value)
    badge_number = Column(String, unique=True, index=True, nullable=True)
    station_id = Column(Integer, ForeignKey("police_stations.station_id", ondelete="SET NULL"), nullable=True)
    phone = Column(String, nullable=True)
    is_verified = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    police_station = relationship("PoliceStation", back_populates="users")
    investigations = relationship("Investigation", back_populates="lead_officer")


