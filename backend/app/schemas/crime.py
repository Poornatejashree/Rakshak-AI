from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

# Crime Category Schemas
class CrimeCategoryBase(BaseModel):
    category_name: str = Field(..., min_length=2, max_length=100)
    description: Optional[str] = None
    is_active: Optional[bool] = True

class CrimeCategoryCreate(CrimeCategoryBase):
    pass

class CrimeCategoryUpdate(BaseModel):
    category_name: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None

class CrimeCategoryResponse(CrimeCategoryBase):
    category_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Crime Location Schemas
class CrimeLocationBase(BaseModel):
    address: str = Field(..., min_length=3, max_length=255)
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    district_id: int
    police_station_id: int
    is_active: Optional[bool] = True

class CrimeLocationCreate(CrimeLocationBase):
    pass

class CrimeLocationUpdate(BaseModel):
    address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    district_id: Optional[int] = None
    police_station_id: Optional[int] = None
    is_active: Optional[bool] = None

class CrimeLocationResponse(CrimeLocationBase):
    location_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
