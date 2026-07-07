from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class SuspectBase(BaseModel):
    fir_id: int
    name: str = Field(..., min_length=2, max_length=100)
    alias: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[int] = Field(None, gt=0)
    criminal_history: Optional[str] = None
    wanted_status: str = Field(..., description="Wanted, Arrested, Absconding, Under Surveillance")
    is_active: Optional[bool] = True

class SuspectCreate(SuspectBase):
    pass

class SuspectUpdate(BaseModel):
    fir_id: Optional[int] = None
    name: Optional[str] = None
    alias: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[int] = Field(None, gt=0)
    criminal_history: Optional[str] = None
    wanted_status: Optional[str] = None
    is_active: Optional[bool] = None

class SuspectResponse(SuspectBase):
    suspect_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
