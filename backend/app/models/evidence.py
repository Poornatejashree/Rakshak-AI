from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class Evidence(Base):
    __tablename__ = "evidence"

    evidence_id = Column(Integer, primary_key=True, index=True)
    fir_id = Column(Integer, ForeignKey("firs.fir_id", ondelete="CASCADE"), nullable=False)
    type = Column(String, nullable=False)
    description = Column(String, nullable=True)
    storage_location = Column(String, nullable=True)
    chain_of_custody = Column(String, nullable=True)
    status = Column(String, nullable=False)  # Collected, Analyzed, In Court, Released
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    fir = relationship("FIR", back_populates="evidence")
