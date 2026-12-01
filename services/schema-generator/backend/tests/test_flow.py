from uuid import uuid4
from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from jose import jwt
from pymongo import MongoClient

from app.config.settings import settings
from app.main import app
from app.services.ai_service import AIService


def admin_headers(secret, audience="schema-generator"):
    token = jwt.encode(
        {"sub": "main-admin", "iss": "navig8-backend", "aud": audience,
         "exp": datetime.now(UTC) + timedelta(minutes=1)},
        secret,
        algorithm="HS256",
    )
    return {"Authorization": "Bearer " + token}


def test_generator_rejects_untrusted_requests(monkeypatch):
    secret = "generator-test-signing-key-000000"
    monkeypatch.setattr(settings, "GENERATOR_SECRET_KEY", secret)
    client = TestClient(app)
    assert client.post("/api/v1/auth/token").status_code == 404
    assert client.get("/api/v1/proposals").status_code == 401
    assert client.get("/api/v1/proposals", headers=admin_headers(secret, "other-api")).status_code == 401
    assert client.get("/api/v1/proposals", headers=admin_headers("wrong-key")).status_code == 401
    assert client.get("/api/v1/generate/debug/routes", headers=admin_headers(secret)).status_code == 200


def test_approved_schema_export(monkeypatch):
    name = "navig8_test_" + uuid4().hex
    monkeypatch.setattr(settings, "DB_NAME", name)
    secret = "generator-test-signing-key-000000"
    monkeypatch.setattr(settings, "GENERATOR_SECRET_KEY", secret)

    async def generate(self, property_name, *args):
        return {"schema_definition":{"name":property_name,"fields":[],"json_schema":{"title":property_name,"type":"object","properties":{}}},"ai_provider":"fixture","ai_model":"fixture"}
    monkeypatch.setattr(AIService,"generate_schema",generate)
    api = "/api/v1"
    try:
        with TestClient(app) as client:
            admin = admin_headers(secret)
            data = {"property_name":"Microscope"}
            assert client.post(api+"/generate",json=data).status_code == 401
            proposal = client.post(api+"/generate",headers=admin,json=data)
            assert proposal.status_code == 200, proposal.text
            approved = client.post(api+"/approvals/proposals/"+proposal.json()["proposal_id"]+"/approve",headers=admin,json={})
            assert approved.status_code == 200, approved.text
            rows = client.get(api+"/schemas",headers=admin).json()
            schema_path = api + "/schemas/" + rows[0]["schema_id"]
            result = client.get(schema_path + "/export", headers=admin)
            assert result.json()["title"] == "Microscope"
            assert client.delete(schema_path).status_code == 401
            assert client.delete(schema_path, headers=admin).status_code == 204
            assert client.delete(schema_path, headers=admin).status_code == 204
            assert client.get(api + "/schemas", headers=admin).json() == []
            assert client.get(schema_path + "/export", headers=admin).status_code == 404
            assert client.get(api + "/proposals", headers=admin).json()[0]["status"] == "approved"
            with MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=3000) as connection:
                stored = connection[name].schemas.find_one({"schema_id": rows[0]["schema_id"]})
                assert stored["removed_by"] == "main-admin"
                assert stored["schema_definition"]["name"] == "Microscope"
    finally:
        with MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=3000) as connection:
            connection.drop_database(name)

