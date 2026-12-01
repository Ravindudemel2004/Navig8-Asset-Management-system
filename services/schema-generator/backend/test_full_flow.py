import requests
import json

print('=== Testing Full Auth Flow ===')

# 1. Test login
print('\n1. Login:')
r = requests.post('http://localhost:8000/api/v1/auth/token', data={'username': 'testuser', 'password': 'testpass'})
print('   Status:', r.status_code)
token_data = r.json()
print('   Token:', token_data['access_token'][:30] + '...')
print('   Token type:', token_data['token_type'])

token = token_data['access_token']
headers = {'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json'}

# 2. Test /auth/me
print('\n2. Get current user:')
r = requests.get('http://localhost:8000/api/v1/auth/me', headers=headers)
print('   Status:', r.status_code)
print('   User:', r.json())

# 3. Test generate schema
print('\n3. Generate schema:')
body = {'property_name': 'Industrial Air Compressor'}
r = requests.post('http://localhost:8000/api/v1/generate', json=body, headers=headers)
print('   Status:', r.status_code)
result = r.json()
print('   Proposal ID:', result['proposal_id'])
print('   Schema name:', result['schema']['name'])
print('   Fields count:', len(result['schema']['fields']))
print('   Status:', result['status'])

proposal_id = result['proposal_id']

# 4. Test list proposals
print('\n4. List proposals:')
r = requests.get('http://localhost:8000/api/v1/proposals', headers=headers)
print('   Status:', r.status_code)
print('   Count:', len(r.json()))

# 5. Test get proposal
print('\n5. Get proposal:')
r = requests.get('http://localhost:8000/api/v1/proposals/' + proposal_id, headers=headers)
print('   Status:', r.status_code)
print('   Property:', r.json()['property_name'])

# 6. Test dashboard stats
print('\n6. Dashboard stats:')
r = requests.get('http://localhost:8000/api/v1/schemas/dashboard/stats', headers=headers)
print('   Status:', r.status_code)
print('   Stats:', r.json())

# 7. Test approve (requires approver role)
print('\n7. Approve proposal (as testuser - should fail):')
r = requests.post('http://localhost:8000/api/v1/approvals/proposals/' + proposal_id + '/approve', json={}, headers=headers)
print('   Status:', r.status_code)
print('   Response:', r.json())

# 8. Test with approver user
print('\n8. Login as approver:')
r = requests.post('http://localhost:8000/api/v1/auth/token', data={'username': 'approver', 'password': 'testpass'})
approver_token = r.json()['access_token']
approver_headers = {'Authorization': 'Bearer ' + approver_token, 'Content-Type': 'application/json'}
print('   Approver token obtained')

print('\n9. Approve proposal (as approver):')
r = requests.post('http://localhost:8000/api/v1/approvals/proposals/' + proposal_id + '/approve', json={}, headers=approver_headers)
print('   Status:', r.status_code)
if r.status_code == 200:
    print('   Schema ID:', r.json()['schema_id'])
    print('   Version:', r.json()['version'])

# 10. Test list approved schemas
print('\n10. List approved schemas:')
r = requests.get('http://localhost:8000/api/v1/schemas', headers=headers)
print('    Status:', r.status_code)
print('    Count:', len(r.json()))

print('\n=== All Tests Complete ===')