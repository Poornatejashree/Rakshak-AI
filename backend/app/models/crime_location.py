from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float, ForeignKey, CheckConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class CrimeLocation(Base):
    __tablename__ = "crime_locations"

    location_id = Column(Integer, primary_key=True, index=True)
    address = Column(String, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    district_id = Column(Integer, ForeignKey("districts.district_id", ondelete="CASCADE"), nullable=False)
    police_station_id = Column(Integer, ForeignKey("police_stations.station_id", ondelete="CASCADE"), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Constraints
    __table_args__ = (
        CheckConstraint("latitude >= -90.0 AND latitude <= 90.0", name="chk_crime_location_latitude"),
        CheckConstraint("longitude >= -180.0 AND longitude <= 180.0", name="chk_crime_location_longitude"),
    )

    # Relationships
    district = relationship("District", back_populates="crime_locations")
    police_station = relationship("PoliceStation", back_populates="crime_locations")
    firs = relationship("FIR", back_populates="location", cascade="all, delete-orphan")
