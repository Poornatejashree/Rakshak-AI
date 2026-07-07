from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models import Victim, User, UserRole
from app.schemas.victim import VictimCreate, VictimUpdate, VictimResponse
from app.core.dependencies import get_current_user, RoleChecker
from app.core.errors import NotFoundException, ForbiddenException

router = APIRouter()

@router.post("/", response_model=VictimResponse, status_code=status.HTTP_201_CREATED)
def create_victim(
    victim_data: VictimCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.OFFICER]))
):
    """Add a victim profile to an FIR case. Restricted to Admins and Officers."""
    new_victim = Victim(
        fir_id=victim_data.fir_id,
        name=victim_data.name,
        gender=victim_data.gender,
        age=victim_data.age,
        phone=victim_data.phone,
        address=victim_data.address,
        is_active=victim_data.is_active
    )
    db.add(new_victim)
    db.commit()
    db.refresh(new_victim)
    return new_victim

@router.get("/", response_model=List[VictimResponse])
def list_victims(
    fir_id: Optional[int] = Query(None),
    gender: Optional[str] = Query(None),
    name_query: Optional[str] = Query(None, alias="name"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all victims. Supports pagination and filters by FIR ID, gender, and name lookup."""
    query = db.query(Victim).filter(Victim.is_active == True)

    if fir_id:
        query = query.filter(Victim.fir_id == fir_id)
    if gender:
        query = query.filter(Victim.gender == gender)
    if name_query:
        query = query.filter(Victim.name.ilike(f"%{name_query}%"))

    victims = query.offset(skip).limit(limit).all()
    return victims

@router.get("/{victim_id}", response_model=VictimResponse)
def read_victim(
    victim_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve details of a specific victim profile."""
    victim = db.query(Victim).filter(Victim.victim_id == victim_id, Victim.is_active == True).first()
    if not victim:
        raise NotFoundException(detail="Victim profile not found")
    return victim

@router.put("/{victim_id}", response_model=VictimResponse)
def update_victim(
    victim_id: int,
    victim_update: VictimUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.OFFICER]))
):
    """Update a victim profile. Restricted to Admins and Officers."""
    victim = db.query(Victim).filter(Victim.victim_id == victim_id, Victim.is_active == True).first()
    if not victim:
        raise NotFoundException(detail="Victim profile not found")

    if victim_update.fir_id is not None:
        victim.fir_id = victim_update.fir_id
    if victim_update.name is not None:
        victim.name = victim_update.name
    if victim_update.gender is not None:
        victim.gender = victim_update.gender
    if victim_update.age is not None:
        victim.age = victim_update.age
    if victim_update.phone is not None:
        victim.phone = victim_update.phone
    if victim_update.address is not None:
        victim.address = victim_update.address
    if victim_update.is_active is not None:
        victim.is_active = victim_update.is_active

    db.commit()
    db.refresh(victim)
    return victim

@router.delete("/{victim_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_victim(
    victim_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.OFFICER]))
):
    """Delete a victim profile (soft delete). Restricted to Admins and Officers."""
    victim = db.query(Victim).filter(Victim.victim_id == victim_id, Victim.is_active == True).first()
    if not victim:
        raise NotFoundException(detail="Victim profile not found")

    victim.is_active = False
    db.commit()
    return None
