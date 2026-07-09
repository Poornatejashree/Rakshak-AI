import pytest
from unittest.mock import MagicMock
from app.database_neo4j import neo4j_db

def get_token(client, email, password):
    response = client.post(
        "/api/auth/login",
        json={"username": email, "password": password}
    )
    return response.json()["access_token"]

def test_graph_stats_offline_fallback(client, monkeypatch):
    """
    Test that the graph stats endpoint works and falls back gracefully
    when Neo4j is offline.
    """
    monkeypatch.setattr(neo4j_db, "driver", None)
    
    token = get_token(client, "admin_test@rakshak.gov", "adminpassword")
    headers = {"Authorization": f"Bearer {token}"}
    
    response = client.get("/api/graph/stats", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "offline"
    assert data["nodes"] == 0
    assert data["relationships"] == 0

def test_graph_query_offline_error(client, monkeypatch):
    """
    Test that the graph query endpoint raises a 503 Service Unavailable
    when the database driver is offline.
    """
    monkeypatch.setattr(neo4j_db, "driver", None)
    
    token = get_token(client, "admin_test@rakshak.gov", "adminpassword")
    headers = {"Authorization": f"Bearer {token}"}
    
    response = client.post(
        "/api/graph/query",
        json={"query": "MATCH (n) RETURN n LIMIT 10"},
        headers=headers
    )
    assert response.status_code == 503
    assert "offline" in response.json()["error"]["message"].lower()

def test_graph_generate_offline_error(client, monkeypatch):
    """
    Test that the graph template endpoint raises a 503 Service Unavailable
    when the database driver is offline.
    """
    monkeypatch.setattr(neo4j_db, "driver", None)
    
    token = get_token(client, "admin_test@rakshak.gov", "adminpassword")
    headers = {"Authorization": f"Bearer {token}"}
    
    response = client.post(
        "/api/graph/generate",
        json={"template": "shortest_path", "params": {"source": "A", "target": "B"}},
        headers=headers
    )
    assert response.status_code == 503

def test_graph_query_with_mocked_driver(client, monkeypatch):
    """
    Test that graph query parses mock neo4j nodes and returns them
    correctly structured for Cytoscape.js.
    """
    mock_driver = MagicMock()
    mock_session = MagicMock()
    mock_result = MagicMock()
    
    # Mock records returned by query execution
    from neo4j.graph import Node
    
    class MockNode(Node):
        def __init__(self, element_id, labels, properties):
            self._element_id = element_id
            self._labels = labels
            self._properties = properties
            
        @property
        def element_id(self):
            return self._element_id
            
        @property
        def labels(self):
            return self._labels
            
        def get(self, key, default=None):
            return self._properties.get(key, default)
            
        def __getitem__(self, key):
            return self._properties[key]

    # Create mock Node
    mock_node = MockNode(
        element_id="mock_s_1",
        labels={"Person", "Suspect"},
        properties={
            "id": "s_1",
            "name": "Mock Suspect",
            "wanted_status": "Wanted",
            "status": "Active",
            "val": 26
        }
    )
    
    # Create mock record
    mock_record = MagicMock()
    mock_record.keys.return_value = ["n"]
    mock_record.__getitem__.side_effect = lambda key: mock_node if key == "n" else None
    
    mock_result.__iter__.return_value = [mock_record]
    mock_session.run.return_value = mock_result
    mock_driver.session.return_value.__enter__.return_value = mock_session
    
    monkeypatch.setattr(neo4j_db, "driver", mock_driver)
    
    token = get_token(client, "admin_test@rakshak.gov", "adminpassword")
    headers = {"Authorization": f"Bearer {token}"}
    
    response = client.post(
        "/api/graph/query",
        json={"query": "MATCH (n:Suspect) RETURN n LIMIT 1"},
        headers=headers
    )
    
    assert response.status_code == 200
    data = response.json()
    assert "nodes" in data
    assert len(data["nodes"]) == 1
    assert data["nodes"][0]["data"]["id"] == "s_1"
    assert data["nodes"][0]["data"]["type"] == "Suspect"
    assert data["nodes"][0]["data"]["label"] == "Mock Suspect"

def test_dashboard_criminal_network_fallback(client, monkeypatch):
    """
    Test that the criminal network endpoint runs and falls back gracefully.
    """
    monkeypatch.setattr(neo4j_db, "driver", None)
    
    token = get_token(client, "admin_test@rakshak.gov", "adminpassword")
    headers = {"Authorization": f"Bearer {token}"}
    
    response = client.get("/api/analytics/criminal-network", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "nodes" in data
    assert "edges" in data
    assert len(data["nodes"]) > 0
    # verify nested cytoscape format
    assert "data" in data["nodes"][0]
    assert "id" in data["nodes"][0]["data"]
