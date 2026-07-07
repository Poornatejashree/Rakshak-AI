from pydantic import BaseModel, EmailStr, Field
from datetime import datetime
from typing import Optional
from app.models.user import UserRole

class UserBase(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    role: UserRole = Field(default=UserRole.ANALYST, description="Admin, Officer, Analyst")
    badge_number: Optional[str] = Field(default=None, max_length=50)
    station_id: Optional[int] = None
    phone: Optional[str] = None
    is_verified: Optional[bool] = False
    is_active: Optional[bool] = True

class UserCreate(UserBase):
    password: str = Field(..., min_length=6)

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[UserRole] = None
    badge_number: Optional[str] = None
    station_id: Optional[int] = None
    phone: Optional[str] = None
    is_verified: Optional[bool] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None

class UserResponse(BaseModel):
    user_id: int
    full_name: str
    email: EmailStr
    role: UserRole
    badge_number: Optional[str]
    station_id: Optional[int]
    phone: Optional[str]
    is_verified: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


