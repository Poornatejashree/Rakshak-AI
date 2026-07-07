import pytest
from datetime import datetime, timedelta
from app.analytics import (
    CrimeTrendAnalyzer,
    CrimeHotspotPredictor,
    CrimeRiskScorer,
    CrimeAnomalyDetector,
    CrimePatternDiscoverer
)

# ----------------- TEST CRIME TREND ANALYZER -----------------

def test_trend_analysis():
    analyzer = CrimeTrendAnalyzer()
    
    # Generate 15 monthly crime dates (some in Jan, some in Feb, etc.)
    base_date = datetime(2026, 1, 15)
    dates = []
    for m in range(8):  # 8 months
        for count in range(2 + m):  # increasing crime trend
            dates.append(base_date + timedelta(days=30.5 * m))

    results = analyzer.analyze_trends(dates, forecast_months=3)
    
    assert len(results) > 0
    # The last elements should be marked as forecast
    forecasts = [r for r in results if r["is_forecast"]]
    assert len(forecasts) == 3
    # Check that incidents are positive numbers
    for r in results:
        assert r["incidents"] >= 0
        assert "label" in r
        assert "resolved" in r

# ----------------- TEST HOTSPOT PREDICTOR -----------------

def test_hotspot_prediction():
    predictor = CrimeHotspotPredictor()
    
    # Generate mock incidents to train
    incidents = []
    base_time = datetime(2026, 6, 1, 12, 0)
    for i in range(50):
        # District 1 has a cluster (hotspot)
        district = 1 if i % 2 == 0 else 2
        incidents.append({
            "datetime": base_time + timedelta(hours=i * 2),
            "category_id": 1 if i % 3 == 0 else 2,
            "district_id": district,
            "latitude": 28.6 + (0.01 * district),
            "longitude": 77.2 + (0.01 * district),
            "is_hotspot": 1 if i % 3 == 0 else 0
        })

        
    # Train
    success = predictor.train(incidents)
    assert success is True
    assert predictor.trained is True
    
    # Predict
    prob = predictor.predict_hotspot_probability(
        hour=23,
        day_of_week=4,
        month=6,
        category_id=1,
        district_id=1,
        latitude=28.61,
        longitude=77.21
    )
    assert 0.0 <= prob <= 1.0

# ----------------- TEST RISK SCORER -----------------

def test_risk_scoring():
    scorer = CrimeRiskScorer()
    
    # 3 locations
    locations = [
        {"location_id": 1, "address": "Loc 1"},
        {"location_id": 2, "address": "Loc 2"},
        {"location_id": 3, "address": "Loc 3"}
    ]
    
    # 6 incidents
    incidents = [
        {"location_id": 1, "category_name": "Homicide"}, # High severity
        {"location_id": 1, "category_name": "Robbery"},
        {"location_id": 2, "category_name": "Fraud"},     # Low severity
        {"location_id": 2, "category_name": "Cybercrime"},
        {"location_id": 3, "category_name": "Burglary"}
    ]
    
    scored = scorer.compute_risk_scores(incidents, locations)
    
    assert len(scored) == 3
    # Risk scores should be scaled between 10 and 98
    for s in scored:
        assert 10.0 <= s["risk_score"] <= 98.0
        
    # Loc 1 (Homicide + Robbery) should have a higher risk score than Loc 2 (Fraud + Cybercrime)
    loc1_score = next(x["risk_score"] for x in scored if x["location_id"] == 1)
    loc2_score = next(x["risk_score"] for x in scored if x["location_id"] == 2)
    assert loc1_score > loc2_score

# ----------------- TEST ANOMALY DETECTOR -----------------

def test_anomaly_detection():
    detector = CrimeAnomalyDetector(contamination=0.1)
    
    # 20 transactions (one is a huge outlier/anomaly)
    transactions = []
    base_time = datetime(2026, 7, 1, 10, 0)
    for i in range(20):
        transactions.append({
            "transaction_id": i + 1,
            "amount": 5000.0 + (i * 200.0), # regular small amounts
            "transaction_date": base_time + timedelta(hours=i),
            "transaction_type": "Cash"
        })
    # Add anomaly
    transactions.append({
        "transaction_id": 21,
        "amount": 950000.0, # huge outlier amount!
        "transaction_date": base_time + timedelta(hours=2),
        "transaction_type": "Wire Transfer"
    })
    
    results = detector.detect_transaction_anomalies(transactions)
    
    assert len(results) == 21
    # Check that transaction 21 is identified as anomaly
    anomaly_21 = next(x for x in results if x["transaction_id"] == 21)
    assert anomaly_21["is_anomaly"] is True
    assert anomaly_21["anomaly_score"] < 0.0

# ----------------- TEST PATTERN DISCOVERY -----------------

def test_pattern_discovery():
    discoverer = CrimePatternDiscoverer(eps=0.15, min_samples=3)
    
    # Create spatial clusters of crimes
    incidents = []
    # Cluster 1 around (28.60, 77.20) at hour 14:00
    for i in range(4):
        incidents.append({
            "incident_id": i + 1,
            "latitude": 28.60 + (i * 0.001),
            "longitude": 77.20 + (i * 0.001),
            "crime_datetime": datetime(2026, 6, 5, 14, 0)
        })
    # Cluster 2 around (28.80, 77.40) at hour 23:00
    for i in range(4):
        incidents.append({
            "incident_id": i + 5,
            "latitude": 28.80 + (i * 0.001),
            "longitude": 77.40 + (i * 0.001),
            "crime_datetime": datetime(2026, 6, 5, 23, 0)
        })
    # Noise point
    incidents.append({
        "incident_id": 9,
        "latitude": 29.50,
        "longitude": 78.10,
        "crime_datetime": datetime(2026, 6, 5, 8, 0)
    })
    
    results = discoverer.discover_patterns(incidents)
    
    assert len(results) == 9
    
    # Incident 9 (noise) should have cluster -1
    noise_inc = next(x for x in results if x["incident_id"] == 9)
    assert noise_inc["pattern_cluster"] == -1
    
    # Incidents in cluster 1 and 2 should have non-negative labels
    c1_labels = [x["pattern_cluster"] for x in results if x["incident_id"] <= 4]
    c2_labels = [x["pattern_cluster"] for x in results if 5 <= x["incident_id"] <= 8]
    
    # All members in the same cluster should have the same label
    assert len(set(c1_labels)) == 1
    assert c1_labels[0] >= 0
    
    assert len(set(c2_labels)) == 1
    assert c2_labels[0] >= 0
    
    # Cluster 1 and cluster 2 should be different
    assert c1_labels[0] != c2_labels[0]
