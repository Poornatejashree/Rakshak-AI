from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class FIR(Base):
    __tablename__ = "firs"

    fir_id = Column(Integer, primary_key=True, index=True)
    fir_number = Column(String, unique=True, index=True, nullable=False)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    crime_datetime = Column(DateTime, index=True, nullable=False)
    report_datetime = Column(DateTime, default=datetime.utcnow, nullable=False)
    status = Column(String, index=True, nullable=False)  # Draft, Active, Closed, Under Investigation
    priority = Column(String, index=True, nullable=False)  # Low, Medium, High, Critical
    category_id = Column(Integer, ForeignKey("crime_categories.category_id", ondelete="RESTRICT"), index=True, nullable=False)
    location_id = Column(Integer, ForeignKey("crime_locations.location_id", ondelete="RESTRICT"), nullable=False)
    officer_id = Column(Integer, ForeignKey("users.user_id", ondelete="RESTRICT"), nullable=False)
    station_id = Column(Integer, ForeignKey("police_stations.station_id", ondelete="RESTRICT"), index=True, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    category = relationship("CrimeCategory", back_populates="firs")
    location = relationship("CrimeLocation", back_populates="firs")
    officer = relationship("User")
    police_station = relationship("PoliceStation", back_populates="firs")

    # Cascade relationships to child entities
    victims = relationship("Victim", back_populates="fir", cascade="all, delete-orphan")
    suspects = relationship("Suspect", back_populates="fir", cascade="all, delete-orphan")
    evidence = relationship("Evidence", back_populates="fir", cascade="all, delete-orphan")
    vehicles = relationship("Vehicle", back_populates="fir", cascade="all, delete-orphan")
    weapons = relationship("Weapon", back_populates="fir", cascade="all, delete-orphan")
    transactions = relationship("FinancialTransaction", back_populates="fir", cascade="all, delete-orphan")
    investigations = relationship("Investigation", back_populates="fir", cascade="all, delete-orphan")
