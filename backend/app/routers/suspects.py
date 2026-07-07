from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models import Suspect, User, UserRole
from app.schemas.suspect import SuspectCreate, SuspectUpdate, SuspectResponse
from app.core.dependencies import get_current_user, RoleChecker
from app.core.errors import NotFoundException, ForbiddenException

router = APIRouter()

@router.post("/", response_model=SuspectResponse, status_code=status.HTTP_201_CREATED)
def create_suspect(
    suspect_data: SuspectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.OFFICER]))
):
    """Add a suspect profile to an FIR case. Restricted to Admins and Officers."""
    new_suspect = Suspect(
        fir_id=suspect_data.fir_id,
        name=suspect_data.name,
        alias=suspect_data.alias,
        gender=suspect_data.gender,
        age=suspect_data.age,
        criminal_history=suspect_data.criminal_history,
        wanted_status=suspect_data.wanted_status,
        is_active=suspect_data.is_active
    )
    db.add(new_suspect)
    db.commit()
    db.refresh(new_suspect)
    return new_suspect

@router.get("/", response_model=List[SuspectResponse])
def list_suspects(
    fir_id: Optional[int] = Query(None),
    wanted_status: Optional[str] = Query(None),
    name_query: Optional[str] = Query(None, alias="name"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all suspects. Supports pagination and filters by FIR ID, wanted status, and name lookup."""
    query = db.query(Suspect).filter(Suspect.is_active == True)

    if fir_id:
        query = query.filter(Suspect.fir_id == fir_id)
    if wanted_status:
        query = query.filter(Suspect.wanted_status == wanted_status)
    if name_query:
        query = query.filter(Suspect.name.ilike(f"%{name_query}%") | Suspect.alias.ilike(f"%{name_query}%"))

    suspects = query.offset(skip).limit(limit).all()
    return suspects

@router.get("/{suspect_id}", response_model=SuspectResponse)
def read_suspect(
    suspect_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve details of a specific suspect profile."""
    suspect = db.query(Suspect).filter(Suspect.suspect_id == suspect_id, Suspect.is_active == True).first()
    if not suspect:
        raise NotFoundException(detail="Suspect profile not found")
    return suspect

@router.put("/{suspect_id}", response_model=SuspectResponse)
def update_suspect(
    suspect_id: int,
    suspect_update: SuspectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.OFFICER]))
):
    """Update a suspect profile. Restricted to Admins and Officers."""
    suspect = db.query(Suspect).filter(Suspect.suspect_id == suspect_id, Suspect.is_active == True).first()
    if not suspect:
        raise NotFoundException(detail="Suspect profile not found")

    if suspect_update.fir_id is not None:
        suspect.fir_id = suspect_update.fir_id
    if suspect_update.name is not None:
        suspect.name = suspect_update.name
    if suspect_update.alias is not None:
        suspect.alias = suspect_update.alias
    if suspect_update.gender is not None:
        suspect.gender = suspect_update.gender
    if suspect_update.age is not None:
        suspect.age = suspect_update.age
    if suspect_update.criminal_history is not None:
        suspect.criminal_history = suspect_update.criminal_history
    if suspect_update.wanted_status is not None:
        suspect.wanted_status = suspect_update.wanted_status
    if suspect_update.is_active is not None:
        suspect.is_active = suspect_update.is_active

    db.commit()
    db.refresh(suspect)
    return suspect

@router.delete("/{suspect_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_suspect(
    suspect_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.OFFICER]))
):
    """Delete a suspect profile (soft delete). Restricted to Admins and Officers."""
    suspect = db.query(Suspect).filter(Suspect.suspect_id == suspect_id, Suspect.is_active == True).first()
    if not suspect:
        raise NotFoundException(detail="Suspect profile not found")

    suspect.is_active = False
    db.commit()
    return None
