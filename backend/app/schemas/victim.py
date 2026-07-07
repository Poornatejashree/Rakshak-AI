from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class VictimBase(BaseModel):
    fir_id: int
    name: str = Field(..., min_length=2, max_length=100)
    gender: Optional[str] = None
    age: Optional[int] = Field(None, gt=0)
    phone: Optional[str] = None
    address: Optional[str] = None
    is_active: Optional[bool] = True

class VictimCreate(VictimBase):
    pass

class VictimUpdate(BaseModel):
    fir_id: Optional[int] = None
    name: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[int] = Field(None, gt=0)
    phone: Optional[str] = None
    address: Optional[str] = None
    is_active: Optional[bool] = None

class VictimResponse(VictimBase):
    victim_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
