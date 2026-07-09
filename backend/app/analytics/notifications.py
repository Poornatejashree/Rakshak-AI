from datetime import datetime, timedelta
from sqlalchemy import func
from sqlalchemy.orm import Session
from sklearn.cluster import DBSCAN
import numpy as np
from typing import List

from app.models import FIR, CrimeCategory, CrimeLocation, District, Suspect, PoliceStation, Alert

def run_notification_checks(db: Session) -> List[Alert]:
    """
    Analyzes the database to detect:
    1. Crime spikes (increase in incident categories over last 30 days vs previous 30 days)
    2. High-risk districts (districts with elevated case counts in the last 30 days)
    3. Repeat offenders (suspects flagged in multiple FIR cases)
    4. Emerging crime clusters (spatial-temporal grouping using DBSCAN)
    
    Saves newly detected alerts to the database and returns them.
    """
    new_alerts = []
    
    # 1. Determine baseline reference date (max date in database to support seeded timelines)
    max_date = db.query(func.max(FIR.crime_datetime)).scalar()
    if not max_date:
        max_date = datetime.utcnow()
        
    curr_start = max_date - timedelta(days=30)
    prev_start = max_date - timedelta(days=60)
    
    # --- 1. CRIME SPIKES ---
    curr_counts = db.query(
        CrimeCategory.category_name,
        func.count(FIR.fir_id).label("count")
    ).join(FIR).filter(
        FIR.is_active == True,
        FIR.crime_datetime >= curr_start,
        FIR.crime_datetime <= max_date
    ).group_by(CrimeCategory.category_name).all()
    
    prev_counts = db.query(
        CrimeCategory.category_name,
        func.count(FIR.fir_id).label("count")
    ).join(FIR).filter(
        FIR.is_active == True,
        FIR.crime_datetime >= prev_start,
        FIR.crime_datetime < curr_start
    ).group_by(CrimeCategory.category_name).all()
    
    prev_dict = {cat: count for cat, count in prev_counts}
    
    for cat_name, count_curr in curr_counts:
        count_prev = prev_dict.get(cat_name, 0)
        if count_curr >= 2 and count_curr > count_prev:
            if count_prev == 0:
                pct = 100.0
            else:
                pct = round(((count_curr - count_prev) / count_prev) * 100, 1)
                
            if pct >= 20.0:
                title = f"{cat_name} Spike Alert"
                message = f"{cat_name} count increased by {pct}% (from {count_prev} to {count_curr}) over the last 30 days."
                severity = "critical" if pct >= 50.0 else "high"
                
                alert = save_alert_if_not_exists(db, "Crime Spike", title, message, severity)
                if alert:
                    new_alerts.append(alert)
                    
    # --- 2. HIGH-RISK DISTRICTS ---
    district_counts = db.query(
        District.district_name,
        func.count(FIR.fir_id).label("count")
    ).join(CrimeLocation, CrimeLocation.district_id == District.district_id)\
     .join(FIR, FIR.location_id == CrimeLocation.location_id)\
     .filter(
         FIR.is_active == True,
         FIR.crime_datetime >= curr_start,
         FIR.crime_datetime <= max_date
     ).group_by(District.district_name).all()
     
    for district_name, count in district_counts:
        if count >= 3:
            ai_score = min(98.0, 50.0 + count * 8.0)
            title = f"{district_name} Threat Warning"
            message = f"District '{district_name}' classified as CRITICAL Risk Level with AI score {ai_score}% due to {count} recent incidents."
            severity = "critical" if ai_score >= 80.0 else "high"
            
            alert = save_alert_if_not_exists(db, "High-Risk District", title, message, severity)
            if alert:
                new_alerts.append(alert)
                
    # --- 3. REPEAT OFFENDERS ---
    repeat_offenders = db.query(
        Suspect.name,
        func.count(Suspect.suspect_id).label("count")
    ).filter(
        Suspect.is_active == True
    ).group_by(Suspect.name).having(func.count(Suspect.suspect_id) >= 2).all()
    
    for offender_name, count in repeat_offenders:
        firs_linked = db.query(FIR).join(Suspect).filter(
            Suspect.name == offender_name,
            Suspect.is_active == True,
            FIR.is_active == True
        ).limit(5).all()
        
        fir_nums = [f.fir_number for f in firs_linked]
        title = f"Repeat Offender Activity: {offender_name}"
        message = f"Flagged offender '{offender_name}' cited in {count} active case files: {', '.join(fir_nums)}."
        severity = "high"
        
        alert = save_alert_if_not_exists(db, "Repeat Offender", title, message, severity)
        if alert:
            new_alerts.append(alert)
            
    # --- 4. EMERGING CRIME CLUSTERS ---
    recent_locations = db.query(
        FIR.fir_id,
        CrimeLocation.latitude,
        CrimeLocation.longitude,
        CrimeCategory.category_name,
        PoliceStation.station_name
    ).join(CrimeLocation, FIR.location_id == CrimeLocation.location_id)\
     .join(CrimeCategory, FIR.category_id == CrimeCategory.category_id)\
     .join(PoliceStation, CrimeLocation.police_station_id == PoliceStation.station_id)\
     .filter(
         FIR.is_active == True,
         FIR.crime_datetime >= curr_start,
         FIR.crime_datetime <= max_date
     ).all()
     
    if len(recent_locations) >= 3:
        coords = np.array([[loc.latitude, loc.longitude] for loc in recent_locations])
        dbscan = DBSCAN(eps=0.03, min_samples=2)  # ~3km proximity
        labels = dbscan.fit_predict(coords)
        
        clusters = {}
        for idx, label in enumerate(labels):
            if label != -1:
                if label not in clusters:
                    clusters[label] = []
                clusters[label].append(recent_locations[idx])
                
        for label, cluster_items in clusters.items():
            cats = [item.category_name for item in cluster_items]
            pred_cat = max(set(cats), key=cats.count)
            stations = [item.station_name for item in cluster_items]
            pred_station = max(set(stations), key=stations.count)
            
            title = f"Emerging {pred_cat} Cluster"
            message = f"Spatial cluster of {len(cluster_items)} {pred_cat} cases identified near {pred_station} region."
            severity = "high" if len(cluster_items) >= 3 else "medium"
            
            alert = save_alert_if_not_exists(db, "Emerging Crime Cluster", title, message, severity)
            if alert:
                new_alerts.append(alert)
                
    return new_alerts

def save_alert_if_not_exists(db: Session, alert_type: str, title: str, message: str, severity: str) -> Alert:
    """
    Checks if a similar alert has been created in the last 7 days.
    If not, creates and persists a new alert record.
    """
    one_week_ago = datetime.utcnow() - timedelta(days=7)
    exists = db.query(Alert).filter(
        Alert.type == alert_type,
        Alert.title == title,
        Alert.timestamp >= one_week_ago
    ).first()
    
    if not exists:
        new_alert = Alert(
            type=alert_type,
            title=title,
            message=message,
            severity=severity,
            timestamp=datetime.utcnow(),
            is_read=False,
            is_active=True
        )
        db.add(new_alert)
        db.commit()
        db.refresh(new_alert)
        return new_alert
    return None
