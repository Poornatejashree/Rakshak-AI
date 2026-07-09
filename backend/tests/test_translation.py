import pytest
import json
from app.core.translation import detect_language, IndicTransTranslator

def test_language_detection():
    # English inputs
    assert detect_language("Hello, how are you?") == "en"
    assert detect_language("Check details of FIR-2026-0001") == "en"
    
    # Kannada inputs
    assert detect_language("ನಮಸ್ಕಾರ") == "kn"
    assert detect_language("ಎಫ್ಐಆರ್-2026-0001 ಸ್ಥಿತಿಯನ್ನು ತೋರಿಸಿ") == "kn"
    assert detect_language("ಶಂಕಿತ ಯಾರು?") == "kn"
    
    # Mixed strings containing Kannada should flag as Kannada
    assert detect_language("Check status of ಎಫ್ಐಆರ್-2026-0001") == "kn"

def test_bidirectional_translation():
    # 1. Kannada to English query translation
    assert "FIR-2026-0001" in IndicTransTranslator.translate("ಎಫ್ಐಆರ್-2026-0001", "kn", "en")
    assert "details of" in IndicTransTranslator.translate("ವಿವರಗಳನ್ನು ತಿಳಿಸಿ", "kn", "en").lower()
    assert "suspect" in IndicTransTranslator.translate("ಶಂಕಿತ ಯಾರು?", "kn", "en").lower()
    
    # 2. English to Kannada response translation
    # Statuses
    assert IndicTransTranslator.translate("Under Investigation", "en", "kn") == "ತನಿಖೆಯಲ್ಲಿದೆ"
    assert IndicTransTranslator.translate("Active", "en", "kn") == "ಸಕ್ರಿಯ"
    
    # Templates
    assert "ಪ್ರಕರಣದ ಕಡತ ಕಂಡುಬಂದಿದೆ" in IndicTransTranslator.translate("### Crime Vision RAG Retrieval: Case File Found", "en", "kn")
    assert "ವಾರಂಟ್ ಸ್ಥಿತಿ" in IndicTransTranslator.translate("Warrant Status", "en", "kn")

def get_token(client, email, password):
    response = client.post(
        "/api/auth/login",
        json={"username": email, "password": password}
    )
    return response.json()["access_token"]

def test_chat_multilingual_integration(client):
    """
    Test that the chat stream endpoint supports language detection and translation
    payloads for Kannada and English.
    """
    token = get_token(client, "admin_test@rakshak.gov", "adminpassword")
    headers = {"Authorization": f"Bearer {token}"}
    
    # Query in Kannada (which should auto-translate response text to Kannada)
    response = client.post(
        "/api/chat/stream",
        json={"message": "ಎಫ್ಐಆರ್-2026-0001 ಸ್ಥಿತಿ", "session_id": "session-kn-test-1"},
        headers=headers
    )
    
    assert response.status_code == 200
    assert "text/event-stream" in response.headers["content-type"]
    
    events = []
    for line in response.iter_lines():
        if not line:
            continue
        line_str = line.decode("utf-8").strip() if isinstance(line, bytes) else line.strip()
        if line_str.startswith("data: "):
            try:
                payload = json.loads(line_str[6:])
                events.append(payload)
            except Exception:
                pass
                
    # Verify done event contains Kannada followups
    done_events = [ev for ev in events if ev["type"] == "done"]
    assert len(done_events) == 1
    
    suggested = done_events[0]["suggested_follow_ups"]
    assert len(suggested) == 3
    # Check that suggested followups are in Kannada script (contain Kannada characters)
    assert any('\u0c80' <= c <= '\u0cff' for prompt in suggested for c in prompt)
