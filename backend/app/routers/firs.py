from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models import FIR, User, UserRole
from app.schemas.fir import FIRCreate, FIRUpdate, FIRResponse
from app.core.dependencies import get_current_user, RoleChecker
from app.core.errors import NotFoundException, ForbiddenException, ConflictException

router = APIRouter()

@router.post("/", response_model=FIRResponse, status_code=status.HTTP_201_CREATED)
def create_fir(
    fir_data: FIRCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.OFFICER]))
):
    """Create a new FIR case entry. Restricted to Admins and Officers."""
    # Validate fir_number uniqueness
    if db.query(FIR).filter(FIR.fir_number == fir_data.fir_number).first():
        raise ConflictException(detail="FIR number already registered")

    new_fir = FIR(
        fir_number=fir_data.fir_number,
        title=fir_data.title,
        description=fir_data.description,
        crime_datetime=fir_data.crime_datetime,
        status=fir_data.status,
        priority=fir_data.priority,
        category_id=fir_data.category_id,
        location_id=fir_data.location_id,
        officer_id=fir_data.officer_id,
        station_id=fir_data.station_id,
        is_active=fir_data.is_active
    )
    db.add(new_fir)
    db.commit()
    db.refresh(new_fir)
    trigger_alert_check_and_broadcast(db, new_fir)
    return new_fir

@router.get("/", response_model=List[FIRResponse])
def list_firs(
    status_filter: Optional[str] = Query(None, alias="status"),
    priority_filter: Optional[str] = Query(None, alias="priority"),
    category_id: Optional[int] = Query(None),
    station_id: Optional[int] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all FIR cases. Supports pagination and filters by status, priority, category, and station."""
    query = db.query(FIR).filter(FIR.is_active == True)

    if status_filter:
        query = query.filter(FIR.status == status_filter)
    if priority_filter:
        query = query.filter(FIR.priority == priority_filter)
    if category_id:
        query = query.filter(FIR.category_id == category_id)
    if station_id:
        query = query.filter(FIR.station_id == station_id)

    firs = query.offset(skip).limit(limit).all()
    return firs

@router.get("/{fir_id}", response_model=FIRResponse)
def read_fir(
    fir_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve details of a specific FIR case."""
    fir = db.query(FIR).filter(FIR.fir_id == fir_id, FIR.is_active == True).first()
    if not fir:
        raise NotFoundException(detail="FIR case not found")
    return fir

@router.put("/{fir_id}", response_model=FIRResponse)
def update_fir(
    fir_id: int,
    fir_update: FIRUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.OFFICER]))
):
    """Update an FIR case. Restricted to Admins and Officers."""
    fir = db.query(FIR).filter(FIR.fir_id == fir_id, FIR.is_active == True).first()
    if not fir:
        raise NotFoundException(detail="FIR case not found")

    if fir_update.fir_number and fir_update.fir_number != fir.fir_number:
        if db.query(FIR).filter(FIR.fir_number == fir_update.fir_number).first():
            raise ConflictException(detail="FIR number already in use")
        fir.fir_number = fir_update.fir_number

    if fir_update.title is not None:
        fir.title = fir_update.title
    if fir_update.description is not None:
        fir.description = fir_update.description
    if fir_update.crime_datetime is not None:
        fir.crime_datetime = fir_update.crime_datetime
    if fir_update.status is not None:
        fir.status = fir_update.status
    if fir_update.priority is not None:
        fir.priority = fir_update.priority
    if fir_update.category_id is not None:
        fir.category_id = fir_update.category_id
    if fir_update.location_id is not None:
        fir.location_id = fir_update.location_id
    if fir_update.officer_id is not None:
        fir.officer_id = fir_update.officer_id
    if fir_update.station_id is not None:
        fir.station_id = fir_update.station_id
    if fir_update.is_active is not None:
        fir.is_active = fir_update.is_active

    db.commit()
    db.refresh(fir)
    trigger_alert_check_and_broadcast(db, fir)
    return fir

@router.delete("/{fir_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_fir(
    fir_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN]))
):
    """Delete an FIR case (soft delete). Restricted to Admins."""
    fir = db.query(FIR).filter(FIR.fir_id == fir_id, FIR.is_active == True).first()
    if not fir:
        raise NotFoundException(detail="FIR case not found")

    fir.is_active = False
    db.commit()
    trigger_alert_check_and_broadcast(db, fir)
    return None

def trigger_alert_check_and_broadcast(db: Session, new_fir):
    from datetime import datetime
    import asyncio
    import json
    from app.analytics.notifications import run_notification_checks
    from app.routers.dashboard import manager
    
    # 1. Run notification checks
    try:
        new_alerts = run_notification_checks(db)
    except Exception as e:
        new_alerts = []
        
    # 2. Broadcast updates if connection manager has active sockets
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = None
        
    if loop and loop.is_running():
        # Broadcast the case mutation as a toast notification
        case_toast = {
            "id": f"NOTIF-DS-FIR-{new_fir.fir_id}-{int(datetime.utcnow().timestamp())}",
            "type": "New Case Activity",
            "title": f"Case {new_fir.fir_number} Logged",
            "message": f"Incidence case details updated/registered for '{new_fir.title}' (Priority: {new_fir.priority}).",
            "severity": "high" if new_fir.priority in ["Critical", "High"] else "medium",
            "timestamp": datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%S")
        }
        loop.create_task(manager.broadcast(json.dumps(case_toast)))
        
        for alert in new_alerts:
            alert_dict = {
                "id": f"NOTIF-DS-{alert.id}",
                "type": alert.type,
                "title": alert.title,
                "message": alert.message,
                "severity": alert.severity,
                "timestamp": alert.timestamp.strftime("%Y-%m-%dT%H:%M:%S")
            }
            loop.create_task(manager.broadcast(json.dumps(alert_dict)))

