from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float, ForeignKey, CheckConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class FinancialTransaction(Base):
    __tablename__ = "financial_transactions"

    transaction_id = Column(Integer, primary_key=True, index=True)
    fir_id = Column(Integer, ForeignKey("firs.fir_id", ondelete="CASCADE"), nullable=False)
    transaction_type = Column(String, nullable=False)  # Wire Transfer, Cash, Card, Crypto
    amount = Column(Float, nullable=False)
    currency = Column(String, nullable=False, default="INR")
    transaction_date = Column(DateTime, index=True, default=datetime.utcnow, nullable=False)
    bank_name = Column(String, nullable=True)
    account_number = Column(String, nullable=True)
    remarks = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Constraints
    __table_args__ = (
        CheckConstraint("amount >= 0.0", name="chk_transaction_amount"),
    )

    # Relationships
    fir = relationship("FIR", back_populates="transactions")
