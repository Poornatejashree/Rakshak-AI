from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, CheckConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class Victim(Base):
    __tablename__ = "victims"

    victim_id = Column(Integer, primary_key=True, index=True)
    fir_id = Column(Integer, ForeignKey("firs.fir_id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    gender = Column(String, nullable=True)
    age = Column(Integer, nullable=True)
    phone = Column(String, nullable=True)
    address = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Constraints
    __table_args__ = (
        CheckConstraint("age > 0", name="chk_victim_age"),
    )

    # Relationships
    fir = relationship("FIR", back_populates="victims")
