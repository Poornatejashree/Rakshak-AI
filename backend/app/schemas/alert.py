from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class AlertBase(BaseModel):
    type: str
    title: str
    message: str
    severity: str

class AlertCreate(AlertBase):
    pass

class AlertUpdate(BaseModel):
    is_read: Optional[bool] = None
    is_active: Optional[bool] = None

class AlertResponse(AlertBase):
    id: int
    timestamp: datetime
    is_read: bool
    is_active: bool

    class Config:
        orm_mode = True
