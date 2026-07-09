import pytest

def get_token(client, email, password):
    response = client.post(
        "/api/auth/login",
        json={"username": email, "password": password}
    )
    return response.json()["access_token"]

def test_explainable_ai_prediction_response(client):
    """
    Test that the crime-predictions endpoint returns the structured JSON
    including the required Explainable AI (XAI) keys.
    """
    token = get_token(client, "admin_test@rakshak.gov", "adminpassword")
    headers = {"Authorization": f"Bearer {token}"}
    
    response = client.get("/api/analytics/crime-predictions", headers=headers)
    assert response.status_code == 200
    
    data = response.json()
    
    # Verify root keys
    assert "overallModelConfidence" in data
    assert "sectors" in data
    assert "forecastTimeSeries" in data
    assert "explainableAI" in data
    assert "alerts" in data
    assert "modelMetrics" in data
    
    # Check that sectors has items
    sectors = data["sectors"]
    assert len(sectors) > 0
    
    # Validate each sector risk prediction includes Explainable AI structured data
    for sector in sectors:
        assert "sector" in sector
        assert "currentRisk" in sector
        assert "predictedTrend" in sector
        assert "leadingCrime" in sector
        assert "aiScore" in sector
        assert "incidentsCount" in sector
        
        # Verify the requested Explainable AI elements:
        assert "explanation" in sector
        explanation = sector["explanation"]
        
        # 1. Evidence
        assert "evidence" in explanation
        assert isinstance(explanation["evidence"], list)
        assert len(explanation["evidence"]) > 0
        for ev in explanation["evidence"]:
            assert isinstance(ev, str)
            
        # 2. Confidence
        assert "confidence" in explanation
        assert isinstance(explanation["confidence"], (int, float))
        
        # 3. Historical References
        assert "historical_references" in explanation
        assert isinstance(explanation["historical_references"], list)
        assert len(explanation["historical_references"]) > 0
        for ref in explanation["historical_references"]:
            assert isinstance(ref, str)
            
        # 4. Related Crimes
        assert "related_crimes" in explanation
        assert isinstance(explanation["related_crimes"], list)
        assert len(explanation["related_crimes"]) > 0
        for rc in explanation["related_crimes"]:
            assert isinstance(rc, str)
            
        # 5. Feature Importance
        assert "feature_importance" in explanation
        assert isinstance(explanation["feature_importance"], dict)
        assert len(explanation["feature_importance"]) > 0
        for feat, val in explanation["feature_importance"].items():
            assert isinstance(feat, str)
            assert isinstance(val, (int, float))
