from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models import CrimeCategory, CrimeLocation, User, UserRole
from app.schemas.crime import (
    CrimeCategoryCreate, CrimeCategoryUpdate, CrimeCategoryResponse,
    CrimeLocationCreate, CrimeLocationUpdate, CrimeLocationResponse
)
from app.core.dependencies import get_current_user, RoleChecker
from app.core.errors import NotFoundException, ForbiddenException, ConflictException

router = APIRouter()

# ----------------- CRIME CATEGORIES -----------------

@router.post("/categories", response_model=CrimeCategoryResponse, status_code=status.HTTP_201_CREATED)
def create_crime_category(
    cat_data: CrimeCategoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.OFFICER]))
):
    """Create a new crime category. Restricted to Admins and Officers."""
    if db.query(CrimeCategory).filter(CrimeCategory.category_name == cat_data.category_name).first():
        raise ConflictException(detail="Crime category already exists")

    new_cat = CrimeCategory(
        category_name=cat_data.category_name,
        description=cat_data.description,
        is_active=cat_data.is_active
    )
    db.add(new_cat)
    db.commit()
    db.refresh(new_cat)
    return new_cat

@router.get("/categories", response_model=List[CrimeCategoryResponse])
def list_crime_categories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all crime categories."""
    categories = db.query(CrimeCategory).filter(CrimeCategory.is_active == True).all()
    return categories

@router.get("/categories/{category_id}", response_model=CrimeCategoryResponse)
def read_crime_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve details of a specific crime category."""
    cat = db.query(CrimeCategory).filter(CrimeCategory.category_id == category_id, CrimeCategory.is_active == True).first()
    if not cat:
        raise NotFoundException(detail="Crime category not found")
    return cat

@router.put("/categories/{category_id}", response_model=CrimeCategoryResponse)
def update_crime_category(
    category_id: int,
    cat_update: CrimeCategoryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN]))
):
    """Update a crime category. Restricted to Admins."""
    cat = db.query(CrimeCategory).filter(CrimeCategory.category_id == category_id, CrimeCategory.is_active == True).first()
    if not cat:
        raise NotFoundException(detail="Crime category not found")

    if cat_update.category_name and cat_update.category_name != cat.category_name:
        if db.query(CrimeCategory).filter(CrimeCategory.category_name == cat_update.category_name).first():
            raise ConflictException(detail="Crime category name already in use")
        cat.category_name = cat_update.category_name

    if cat_update.description is not None:
        cat.description = cat_update.description
    if cat_update.is_active is not None:
        cat.is_active = cat_update.is_active

    db.commit()
    db.refresh(cat)
    return cat

@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_crime_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN]))
):
    """Delete a crime category (soft delete). Restricted to Admins."""
    cat = db.query(CrimeCategory).filter(CrimeCategory.category_id == category_id, CrimeCategory.is_active == True).first()
    if not cat:
        raise NotFoundException(detail="Crime category not found")

    cat.is_active = False
    db.commit()
    return None

# ----------------- CRIME LOCATIONS -----------------

@router.post("/locations", response_model=CrimeLocationResponse, status_code=status.HTTP_201_CREATED)
def create_crime_location(
    loc_data: CrimeLocationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.OFFICER]))
):
    """Create a new crime location. Restricted to Admins and Officers."""
    new_loc = CrimeLocation(
        address=loc_data.address,
        latitude=loc_data.latitude,
        longitude=loc_data.longitude,
        district_id=loc_data.district_id,
        police_station_id=loc_data.police_station_id,
        is_active=loc_data.is_active
    )
    db.add(new_loc)
    db.commit()
    db.refresh(new_loc)
    return new_loc

@router.get("/locations", response_model=List[CrimeLocationResponse])
def list_crime_locations(
    district_id: Optional[int] = Query(None),
    police_station_id: Optional[int] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all crime locations. Supports pagination and filters by district and police station."""
    query = db.query(CrimeLocation).filter(CrimeLocation.is_active == True)

    if district_id:
        query = query.filter(CrimeLocation.district_id == district_id)
    if police_station_id:
        query = query.filter(CrimeLocation.police_station_id == police_station_id)

    locations = query.offset(skip).limit(limit).all()
    return locations

@router.get("/locations/{location_id}", response_model=CrimeLocationResponse)
def read_crime_location(
    location_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve details of a specific crime location."""
    loc = db.query(CrimeLocation).filter(CrimeLocation.location_id == location_id, CrimeLocation.is_active == True).first()
    if not loc:
        raise NotFoundException(detail="Crime location not found")
    return loc

@router.put("/locations/{location_id}", response_model=CrimeLocationResponse)
def update_crime_location(
    location_id: int,
    loc_update: CrimeLocationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.OFFICER]))
):
    """Update a crime location. Restricted to Admins and Officers."""
    loc = db.query(CrimeLocation).filter(CrimeLocation.location_id == location_id, CrimeLocation.is_active == True).first()
    if not loc:
        raise NotFoundException(detail="Crime location not found")

    if loc_update.address is not None:
        loc.address = loc_update.address
    if loc_update.latitude is not None:
        loc.latitude = loc_update.latitude
    if loc_update.longitude is not None:
        loc.longitude = loc_update.longitude
    if loc_update.district_id is not None:
        loc.district_id = loc_update.district_id
    if loc_update.police_station_id is not None:
        loc.police_station_id = loc_update.police_station_id
    if loc_update.is_active is not None:
        loc.is_active = loc_update.is_active

    db.commit()
    db.refresh(loc)
    return loc

@router.delete("/locations/{location_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_crime_location(
    location_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN]))
):
    """Delete a crime location (soft delete). Restricted to Admins."""
    loc = db.query(CrimeLocation).filter(CrimeLocation.location_id == location_id, CrimeLocation.is_active == True).first()
    if not loc:
        raise NotFoundException(detail="Crime location not found")

    loc.is_active = False
    db.commit()
    return None
