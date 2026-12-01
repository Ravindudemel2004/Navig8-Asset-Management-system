import requests
import json

# Get token
r = requests.post('http://localhost:8000/api/v1/auth/token', data={'username': 'testuser', 'password': 'testpass'})
print('Token status:', r.status_code)
token_data = r.json()
print('Token:', token_data)

# Test schema generation with token
headers = {'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token_data['access_token']}
body = {'property_name': 'Industrial Air Compressor'}
r = requests.post('http://localhost:8000/api/v1/schemas/generate', json=body, headers=headers)
print('Generate status:', r.status_code)
print('Response:', json.dumps(r.json(), indent=2))