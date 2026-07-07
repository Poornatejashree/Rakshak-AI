from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.user import User, UserRole
from app.schemas.user import UserCreate, UserUpdate, UserResponse
from app.core.dependencies import get_current_user, RoleChecker
from app.core.security import get_password_hash
from app.core.errors import NotFoundException, ForbiddenException, ConflictException

router = APIRouter()

@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    user_data: UserCreate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN]))
):
    """Create a new user. Restricted to Admins."""
    if db.query(User).filter(User.email == user_data.email).first():
        raise ConflictException(detail="Email already registered")

    new_user = User(
        full_name=user_data.full_name,
        email=user_data.email,
        password_hash=get_password_hash(user_data.password),
        role=user_data.role.value,
        badge_number=user_data.badge_number,
        station_id=user_data.station_id,
        phone=user_data.phone,
        is_verified=user_data.is_verified,
        is_active=user_data.is_active
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@router.get("/", response_model=List[UserResponse])
def list_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.OFFICER]))
):
    """List users. Restricted to Admins and Officers."""
    users = db.query(User).offset(skip).limit(limit).all()
    return users

@router.get("/{user_id}", response_model=UserResponse)
def read_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get a user by ID. A user can fetch their own profile; Admin and Officer can fetch any profile."""
    if current_user.user_id != user_id and current_user.role not in [UserRole.ADMIN.value, UserRole.OFFICER.value]:
        raise ForbiddenException(detail="Not permitted to view this user profile")
    
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise NotFoundException(detail="User not found")
    return user

@router.put("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    user_update: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a user. A user can update their own profile (except role and active status); Admin can update any fields."""
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise NotFoundException(detail="User not found")

    is_admin = current_user.role == UserRole.ADMIN.value
    is_self = current_user.user_id == user_id

    if not is_admin and not is_self:
        raise ForbiddenException(detail="Not permitted to update this user profile")

    if user_update.full_name is not None:
        user.full_name = user_update.full_name

    if user_update.email and user_update.email != user.email:
        if db.query(User).filter(User.email == user_update.email).first():
            raise ConflictException(detail="Email already in use")
        user.email = user_update.email

    if user_update.password:
        user.password_hash = get_password_hash(user_update.password)

    if user_update.phone is not None:
        user.phone = user_update.phone

    if user_update.badge_number is not None:
        if user_update.badge_number != user.badge_number:
            if db.query(User).filter(User.badge_number == user_update.badge_number).first():
                raise ConflictException(detail="Badge number already in use")
        user.badge_number = user_update.badge_number

    if user_update.station_id is not None:
        user.station_id = user_update.station_id

    # Restrict role, verified and activity updates to Admins
    if user_update.role is not None:
        if not is_admin:
            raise ForbiddenException(detail="Only Admin can update user roles")
        user.role = user_update.role.value

    if user_update.is_verified is not None:
        if not is_admin:
            raise ForbiddenException(detail="Only Admin can modify verification status")
        user.is_verified = user_update.is_verified

    if user_update.is_active is not None:
        if not is_admin:
            raise ForbiddenException(detail="Only Admin can activate/deactivate users")
        user.is_active = user_update.is_active

    db.commit()
    db.refresh(user)
    return user

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN]))
):
    """Delete a user. Restricted to Admins."""
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise NotFoundException(detail="User not found")
        
    # Prevent admin from deleting themselves
    if current_user.user_id == user_id:
        raise ConflictException(detail="Admins cannot delete their own profile")
        
    db.delete(user)
    db.commit()
    return None

