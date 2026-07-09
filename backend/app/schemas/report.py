from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class ReportBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=100)
    description: Optional[str] = None
    classification: str = Field(default="Internal Only")  # Secret, Confidential, Internal Only, Public
    is_active: Optional[bool] = True

class ReportCreate(ReportBase):
    pass

class ReportUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    classification: Optional[str] = None
    status: Optional[str] = None  # Draft, Pending Review, Approved
    is_active: Optional[bool] = None

class ReportResponse(ReportBase):
    report_id: int
    author_id: int
    status: str
    created_at: datetime
    updated_at: datetime
    id: Optional[str] = None
    author: Optional[str] = None
    date: Optional[str] = None

    class Config:
        from_attributes = True
