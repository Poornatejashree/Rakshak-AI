from fastapi import APIRouter, Depends, Query
from typing import List, Dict, Any
from app.core.dependencies import get_current_user, RoleChecker
from app.models.user import User, UserRole

router = APIRouter()

# Role definitions: Admin, Investigator, Analyst, Supervisor

@router.get("/dashboard-stats")
def get_dashboard_stats(current_user: User = Depends(get_current_user)):
    """Returns general overview dashboard counters and critical alerts."""
    return {
        "stats": {
            "totalIncidents": 1420,
            "resolvedIncidents": 985,
            "activeInvestigations": 142,
            "criticalAlertsCount": 12,
            "incidentsChangePercent": 8.4,  # +8.4% compared to last month
            "resolutionRate": 69.3
        },
        "criticalAlerts": [
            {"id": "AL-1092", "type": "High Risk", "desc": "Suspected gang mobilization in Sector 4", "time": "12 mins ago", "severity": "critical"},
            {"id": "AL-1093", "type": "Firearm", "desc": "Shot spotter trigger near Commercial Zone", "time": "25 mins ago", "severity": "critical"},
            {"id": "AL-1094", "type": "Cyber", "desc": "Ransomware detection on municipal grid", "time": "1 hour ago", "severity": "warning"},
            {"id": "AL-1095", "type": "Narcotics", "desc": "High-volume transaction flagged near harbor", "time": "2 hours ago", "severity": "info"}
        ],
        "recentLogs": [
            {"id": 1, "actor": "investigator", "action": "Opened Case #CS-9021", "timestamp": "2026-07-01T23:45:00"},
            {"id": 2, "actor": "supervisor", "action": "Approved warrant request for Cell ID 45A", "timestamp": "2026-07-01T22:30:00"},
            {"id": 3, "actor": "analyst", "action": "Uploaded geospatial profile Sector-9", "timestamp": "2026-07-01T21:15:00"},
            {"id": 4, "actor": "admin", "action": "Updated system permissions for Analyst role", "timestamp": "2026-07-01T20:00:00"}
        ]
    }

@router.get("/crime-types")
def get_crime_types(current_user: User = Depends(get_current_user)):
    """Provides crime categorization data for bar & pie charts."""
    return [
        {"category": "Homicide", "count": 28, "color": "#ef4444"},
        {"category": "Robbery", "count": 184, "color": "#f97316"},
        {"category": "Assault", "count": 312, "color": "#eab308"},
        {"category": "Burglary", "count": 420, "color": "#3b82f6"},
        {"category": "Narcotics", "count": 296, "color": "#10b981"},
        {"category": "Cybercrime", "count": 180, "color": "#8b5cf6"}
    ]

@router.get("/crime-trends")
def get_crime_trends(
    period: str = Query("monthly", pattern="^(weekly|monthly|yearly)$"),
    current_user: User = Depends(get_current_user)
):
    """Provides incident count over time for area and line charts."""
    if period == "weekly":
        return [
            {"label": "Mon", "incidents": 12, "resolved": 8},
            {"label": "Tue", "incidents": 19, "resolved": 14},
            {"label": "Wed", "incidents": 15, "resolved": 10},
            {"label": "Thu", "incidents": 22, "resolved": 18},
            {"label": "Fri", "incidents": 30, "resolved": 21},
            {"label": "Sat", "incidents": 28, "resolved": 19},
            {"label": "Sun", "incidents": 18, "resolved": 15}
        ]
    # Default: monthly
    return [
        {"label": "Jan", "incidents": 120, "resolved": 85},
        {"label": "Feb", "incidents": 110, "resolved": 78},
        {"label": "Mar", "incidents": 145, "resolved": 92},
        {"label": "Apr", "incidents": 130, "resolved": 99},
        {"label": "May", "incidents": 165, "resolved": 120},
        {"label": "Jun", "incidents": 190, "resolved": 135},
        {"label": "Jul", "incidents": 180, "resolved": 110}
    ]

@router.get("/hotspots")
def get_hotspots(current_user: User = Depends(get_current_user)):
    """Provides coordinates, radius, and risk scores for Leaflet Maps."""
    # Centered around a generic urban intelligence zone (e.g. 28.6139, 77.2090 for Delhi/New Delhi context, or similar)
    return [
        {"id": 1, "lat": 28.6139, "lng": 77.2090, "intensity": 0.85, "label": "Connaught Place (Commercial Theft Hub)", "riskScore": "High", "incidents": 42},
        {"id": 2, "lat": 28.6250, "lng": 77.2200, "intensity": 0.92, "label": "Metro Station Zone (Pickpocketing & Assault)", "riskScore": "Critical", "incidents": 68},
        {"id": 3, "lat": 28.5950, "lng": 77.1950, "intensity": 0.50, "label": "South Extension Ring Road (Vehicle Hijack Risk)", "riskScore": "Medium", "incidents": 23},
        {"id": 4, "lat": 28.6400, "lng": 77.1700, "intensity": 0.70, "label": "Industrial Area B (Warehouse Burglaries)", "riskScore": "High", "incidents": 35},
        {"id": 5, "lat": 28.5600, "lng": 77.2500, "intensity": 0.35, "label": "District Border Point (Narcotics Traffic Route)", "riskScore": "Low", "incidents": 12}
    ]

@router.get("/criminal-network")
def get_criminal_network(current_user: User = Depends(get_current_user)):
    """Provides nodes and edges format ready for Cytoscape.js visualization."""
    return {
        "nodes": [
            # Suspects
            {"data": {"id": "n1", "label": "Karan Malhotra (Kingpin)", "type": "Suspect", "role": "Syndicate Leader", "status": "Active", "val": 35}},
            {"data": {"id": "n2", "label": "Vikram Singh (Underboss)", "type": "Suspect", "role": "Enforcer", "status": "Active", "val": 25}},
            {"data": {"id": "n3", "label": "Rajesh Gupta (Financier)", "type": "Suspect", "role": "Money Launderer", "status": "Surveillance", "val": 28}},
            {"data": {"id": "n4", "label": "Amit Paul (Courier)", "type": "Suspect", "role": "Logistics", "status": "Custody", "val": 15}},
            # Victims
            {"data": {"id": "v1", "label": "Priya Sharma", "type": "Victim", "role": "Fraud Victim", "status": "Custody", "val": 12}},
            {"data": {"id": "v2", "label": "Aditya Sen", "type": "Victim", "role": "Assault Victim", "status": "Active", "val": 12}},
            # Vehicles
            {"data": {"id": "veh1", "label": "White Innova (KA-01-MJ-9988)", "type": "Vehicle", "role": "Getaway Car", "status": "Surveillance", "val": 18}},
            {"data": {"id": "veh2", "label": "Black Pulsar (KA-51-AB-1234)", "type": "Vehicle", "role": "Scouting Bike", "status": "Active", "val": 15}},
            # Phone Numbers
            {"data": {"id": "p1", "label": "+91 98860 12345", "type": "Phone", "role": "Burner Phone", "status": "Active", "val": 16}},
            {"data": {"id": "p2", "label": "+91 94480 67890", "type": "Phone", "role": "Secured Line", "status": "Surveillance", "val": 16}},
            # Bank Accounts
            {"data": {"id": "bank1", "label": "HDFC ...4567", "type": "BankAccount", "role": "Shell Account", "status": "Surveillance", "val": 22}},
            {"data": {"id": "bank2", "label": "SBI ...8890", "type": "BankAccount", "role": "Laundering Hub", "status": "Active", "val": 22}},
            # Crime Incidents
            {"data": {"id": "inc1", "label": "Robbery (INC-002)", "type": "Incident", "role": "Jewelry Robbery", "status": "Active", "val": 26}},
            {"data": {"id": "inc2", "label": "Cyber Fraud (INC-015)", "type": "Incident", "role": "Phishing Campaign", "status": "Active", "val": 24}}
        ],
        "edges": [
            # Command / Association
            {"data": {"id": "e1", "source": "n1", "target": "n2", "type": "Command", "weight": 5}},
            {"data": {"id": "e2", "source": "n2", "target": "n4", "type": "Association", "weight": 3}},
            # Financial
            {"data": {"id": "e3", "source": "n1", "target": "bank1", "type": "Financial", "weight": 4}},
            {"data": {"id": "e4", "source": "bank1", "target": "bank2", "type": "Financial", "weight": 3}},
            {"data": {"id": "e5", "source": "n3", "target": "bank2", "type": "Financial", "weight": 5}},
            # Communication
            {"data": {"id": "e6", "source": "n1", "target": "p1", "type": "Communication", "weight": 2}},
            {"data": {"id": "e7", "source": "p1", "target": "p2", "type": "Communication", "weight": 4}},
            {"data": {"id": "e8", "source": "n2", "target": "p2", "type": "Communication", "weight": 2}},
            # Ownership
            {"data": {"id": "e9", "source": "n2", "target": "veh1", "type": "Ownership", "weight": 3}},
            {"data": {"id": "e10", "source": "n4", "target": "veh2", "type": "Ownership", "weight": 2}},
            # Involvement
            {"data": {"id": "e11", "source": "n2", "target": "inc1", "type": "Involvement", "weight": 4}},
            {"data": {"id": "e12", "source": "n4", "target": "inc1", "type": "Involvement", "weight": 3}},
            {"data": {"id": "e13", "source": "v2", "target": "inc1", "type": "Involvement", "weight": 2}},
            {"data": {"id": "e14", "source": "n3", "target": "inc2", "type": "Involvement", "weight": 4}},
            {"data": {"id": "e15", "source": "v1", "target": "inc2", "type": "Involvement", "weight": 2}}
        ]
    }

@router.get("/crime-predictions")
def get_crime_predictions(current_user: User = Depends(get_current_user)):
    """Provides ML forecasting and sector risk matrices."""
    return {
        "overallModelConfidence": 89.2,
        "sectors": [
            {"sector": "Sector 4 (Central)", "currentRisk": "High", "predictedTrend": "Increasing (+12%)", "leadingCrime": "Assault", "aiScore": 87.5, "incidentsCount": 145},
            {"sector": "Sector 9 (East)", "currentRisk": "Critical", "predictedTrend": "Stable", "leadingCrime": "Narcotics", "aiScore": 92.1, "incidentsCount": 210},
            {"sector": "Sector 12 (North)", "currentRisk": "Medium", "predictedTrend": "Decreasing (-5%)", "leadingCrime": "Burglary", "aiScore": 54.3, "incidentsCount": 88},
            {"sector": "Sector 2 (South)", "currentRisk": "Low", "predictedTrend": "Increasing (+20%)", "leadingCrime": "Cybercrime", "aiScore": 38.9, "incidentsCount": 42}
        ],
        "forecastTimeSeries": [
            {"month": "Jul (Act)", "incidents": 180},
            {"month": "Aug (Pred)", "incidents": 195, "lowBound": 182, "highBound": 208},
            {"month": "Sep (Pred)", "incidents": 210, "lowBound": 190, "highBound": 230},
            {"month": "Oct (Pred)", "incidents": 185, "lowBound": 160, "highBound": 210},
            {"month": "Nov (Pred)", "incidents": 170, "lowBound": 142, "highBound": 198}
        ],
        "explainableAI": [
            {"feature": "Historical Density", "impact": 45, "direction": "positive", "description": "High baseline of previous incidents in this sector"},
            {"feature": "Alcohol Shop Proximity", "impact": 18, "direction": "positive", "description": "Density of commercial licenses operating past 11 PM"},
            {"feature": "Weekend Seasonality", "impact": 12, "direction": "positive", "description": "Increased demographic velocity and leisure foot traffic"},
            {"feature": "Patrol Coverage", "impact": -15, "direction": "negative", "description": "Mitigating influence of active beat patrols"},
            {"feature": "CCTV Grid Density", "impact": -10, "direction": "negative", "description": "Mitigating influence of AI camera surveillance mesh"}
        ],
        "alerts": [
            {"id": "a1", "severity": "High", "message": "Assault risk surge projected for next Friday evening in Sector 4 (Central)", "crimeType": "Assault", "confidence": 91.2},
            {"id": "a2", "severity": "Medium", "message": "Spike in burglary projected near Sector 12 warehousing hubs", "crimeType": "Burglary", "confidence": 76.5},
            {"id": "a3", "severity": "Critical", "message": "Cyber phishing campaigns trending upwards targeting elderly citizens", "crimeType": "Cybercrime", "confidence": 94.0}
        ],
        "modelMetrics": [
            {"model": "Bi-LSTM Sequence", "metric": "Accuracy", "value": "89.2%", "status": "Optimized"},
            {"model": "XGBoost Classifier", "metric": "F1-Score", "value": "0.87", "status": "Stable"},
            {"model": "Prophet Seasonality", "metric": "MAP Error", "value": "6.4%", "status": "Nominal"}
        ]
    }


@router.get("/reports")
def get_reports(
    status: str = Query(None),
    current_user: User = Depends(get_current_user)
):
    """Provides list of reports with role-based restriction (e.g. Supervisor approval logs)."""
    all_reports = [
        {"id": "REP-2026-001", "title": "Quarterly Syndicate Mapping", "author": "Analyst 04", "status": "Approved", "date": "2026-06-15", "classification": "Secret"},
        {"id": "REP-2026-002", "title": "Hotspot Density Analytics CP", "author": "Analyst 01", "status": "Pending Review", "date": "2026-06-29", "classification": "Confidential"},
        {"id": "REP-2026-003", "title": "Sector 9 Drug Syndicate Nexus", "author": "Investigator 02", "status": "Approved", "date": "2026-06-20", "classification": "Restricted"},
        {"id": "REP-2026-004", "title": "Machine Learning Prediction Validation", "author": "Analyst 03", "status": "Draft", "date": "2026-07-01", "classification": "Internal Only"}
    ]
    if status:
        return [r for r in all_reports if r["status"].lower() == status.lower()]
    return all_reports

@router.post("/reports/{report_id}/approve")
def approve_report(
    report_id: str,
    current_user: User = Depends(RoleChecker([UserRole.OFFICER, UserRole.ADMIN]))
):
    """Only officer and admin can approve reports."""
    return {"message": f"Report {report_id} has been approved successfully by {current_user.full_name}."}

