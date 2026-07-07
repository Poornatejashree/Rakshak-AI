from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float, ForeignKey, CheckConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class PoliceStation(Base):
    __tablename__ = "police_stations"

    station_id = Column(Integer, primary_key=True, index=True)
    station_name = Column(String, nullable=False)
    district_id = Column(Integer, ForeignKey("districts.district_id", ondelete="CASCADE"), nullable=False)
    station_code = Column(String, unique=True, index=True, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    contact_number = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Constraints
    __table_args__ = (
        CheckConstraint("latitude >= -90.0 AND latitude <= 90.0", name="chk_police_station_latitude"),
        CheckConstraint("longitude >= -180.0 AND longitude <= 180.0", name="chk_police_station_longitude"),
    )

    # Relationships
    district = relationship("District", back_populates="police_stations")
    users = relationship("User", back_populates="police_station", cascade="all, delete-orphan")
    firs = relationship("FIR", back_populates="police_station", cascade="all, delete-orphan")
    crime_locations = relationship("CrimeLocation", back_populates="police_station", cascade="all, delete-orphan")
