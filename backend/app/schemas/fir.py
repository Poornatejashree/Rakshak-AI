from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class FIRBase(BaseModel):
    fir_number: str = Field(..., min_length=3, max_length=50)
    title: str = Field(..., min_length=3, max_length=100)
    description: Optional[str] = None
    crime_datetime: datetime
    status: str = Field(default="Draft")
    priority: str = Field(default="Medium")
    category_id: int
    location_id: int
    officer_id: int
    station_id: int
    is_active: Optional[bool] = True

class FIRCreate(FIRBase):
    pass

class FIRUpdate(BaseModel):
    fir_number: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    crime_datetime: Optional[datetime] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    category_id: Optional[int] = None
    location_id: Optional[int] = None
    officer_id: Optional[int] = None
    station_id: Optional[int] = None
    is_active: Optional[bool] = None

class FIRResponse(FIRBase):
    fir_id: int
    report_datetime: datetime
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
