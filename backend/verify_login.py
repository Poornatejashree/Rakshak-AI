import json
import urllib.request
req = urllib.request.Request(
    'http://127.0.0.1:8001/api/auth/login',
    data=json.dumps({'username':'admin@rakshak.gov','password':'admin123'}).encode(),
    headers={'Content-Type':'application/json'}
)
with urllib.request.urlopen(req, timeout=10) as resp:
    print(resp.read().decode())
