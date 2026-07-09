from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models import Report, User, UserRole
from app.schemas.report import ReportCreate, ReportUpdate, ReportResponse
from app.core.dependencies import get_current_user, RoleChecker
from app.core.errors import NotFoundException, ForbiddenException

router = APIRouter()

def map_report_response(report: Report, db: Session) -> dict:
    from app.models.user import User
    from datetime import datetime
    
    author = db.query(User).filter(User.user_id == report.author_id).first()
    author_name = author.full_name if author else f"Officer {report.author_id}"
    
    return {
        "report_id": report.report_id,
        "title": report.title,
        "description": report.description,
        "classification": report.classification,
        "is_active": report.is_active,
        "author_id": report.author_id,
        "status": report.status,
        "created_at": report.created_at,
        "updated_at": report.updated_at,
        "id": f"REP-2026-{report.report_id:03d}",
        "date": report.created_at.strftime("%Y-%m-%d") if report.created_at else datetime.utcnow().strftime("%Y-%m-%d"),
        "author": author_name
    }

@router.post("/", response_model=ReportResponse, status_code=status.HTTP_201_CREATED)
def create_report(
    report_data: ReportCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.ANALYST]))
):
    """Create a new intelligence report. Restricted to Admins and Analysts."""
    new_report = Report(
        title=report_data.title,
        description=report_data.description,
        author_id=current_user.user_id,
        classification=report_data.classification,
        status="Pending Review",
        is_active=report_data.is_active if report_data.is_active is not None else True
    )
    db.add(new_report)
    db.commit()
    db.refresh(new_report)
    return map_report_response(new_report, db)

@router.get("/", response_model=List[ReportResponse])
def list_reports(
    status_filter: Optional[str] = Query(None, alias="status"),
    classification: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all intelligence reports. Supports pagination and filters by status and classification."""
    query = db.query(Report).filter(Report.is_active == True)

    if status_filter:
        query = query.filter(Report.status == status_filter)
    if classification:
        query = query.filter(Report.classification == classification)

    reports = query.offset(skip).limit(limit).all()
    return [map_report_response(r, db) for r in reports]

@router.get("/{report_id}", response_model=ReportResponse)
def read_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve details of a specific intelligence report."""
    report = db.query(Report).filter(Report.report_id == report_id, Report.is_active == True).first()
    if not report:
        raise NotFoundException(detail="Report not found")
    return map_report_response(report, db)

@router.put("/{report_id}", response_model=ReportResponse)
def update_report(
    report_id: int,
    report_update: ReportUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a report. Only the author or Admin can edit it."""
    report = db.query(Report).filter(Report.report_id == report_id, Report.is_active == True).first()
    if not report:
        raise NotFoundException(detail="Report not found")

    is_author = report.author_id == current_user.user_id
    is_admin = current_user.role == UserRole.ADMIN.value

    if not is_author and not is_admin:
        raise ForbiddenException(detail="Only the author or Admin can edit this report")

    if report_update.title is not None:
        report.title = report_update.title
    if report_update.description is not None:
        report.description = report_update.description
    if report_update.classification is not None:
        report.classification = report_update.classification
    if report_update.status is not None:
        # Prevent non-officer/non-admin from self-approving via standard update
        if report_update.status == "Approved" and current_user.role not in [UserRole.ADMIN.value, UserRole.OFFICER.value]:
            raise ForbiddenException(detail="Only Admin or Officer can approve reports")
        report.status = report_update.status
    if report_update.is_active is not None:
        report.is_active = report_update.is_active

    db.commit()
    db.refresh(report)
    return map_report_response(report, db)

@router.post("/{report_id}/approve")
def approve_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.OFFICER]))
):
    """Approve an intelligence report. Restricted to Admins and Officers."""
    report = db.query(Report).filter(Report.report_id == report_id, Report.is_active == True).first()
    if not report:
        raise NotFoundException(detail="Report not found")

    report.status = "Approved"
    db.commit()
    return {"message": f"Report {report_id} has been approved successfully by {current_user.full_name}."}

@router.delete("/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN]))
):
    """Delete a report (soft delete). Restricted to Admins."""
    report = db.query(Report).filter(Report.report_id == report_id, Report.is_active == True).first()
    if not report:
        raise NotFoundException(detail="Report not found")

    report.is_active = False
    db.commit()
    return None
