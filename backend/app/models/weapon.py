from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class Weapon(Base):
    __tablename__ = "weapons"

    weapon_id = Column(Integer, primary_key=True, index=True)
    fir_id = Column(Integer, ForeignKey("firs.fir_id", ondelete="CASCADE"), nullable=False)
    weapon_type = Column(String, nullable=False)
    serial_number = Column(String, nullable=True)
    description = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    fir = relationship("FIR", back_populates="weapons")
