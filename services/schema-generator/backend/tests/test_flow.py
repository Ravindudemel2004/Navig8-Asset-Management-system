import asyncio
from uuid import uuid4
from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from jose import jwt
from pymongo import MongoClient

from app.config.settings import settings
from app.database import close_db, init_db
from app.database.migrations import SUPPORTED_WORK_MIGRATION
from app.main import app
from app.services.ai_service import AIService
from app.services.validation_service import generate_json_schema, validate_and_enforce_schema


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


def test_supported_work_is_required_and_preserves_model_suggestions():
    for suggestions in ([], ["Inspect circuits", "inspect circuits", "Solder terminals"]):
        result = validate_and_enforce_schema({"name": "Work bench", "fields": [], "supported_work": suggestions})
        assert result["valid"]
        # Admin review can send the generated fields back, including managed fields.
        edited = validate_and_enforce_schema(result["schema"])
        assert edited["valid"]
        schema = generate_json_schema(edited["schema"])
        work = schema["properties"]["supported_work"]
        assert "supported_work" in schema["required"]
        assert work["type"] == "array"
        assert work["items"]["type"] == "string"
        assert work.get("default", []) == (["Inspect circuits", "Solder terminals"] if suggestions else [])


def test_startup_updates_legacy_schema_documents(monkeypatch):
    name = "navig8_test_" + uuid4().hex
    monkeypatch.setattr(settings, "DB_NAME", name)
    definition = {
        "name": "Test equipment",
        "fields": [{"name": "power", "type": "number"}],
        "json_schema": {
            "title": "Test equipment",
            "properties": {"power": {"type": "number", "minimum": 1}},
            "required": ["power"],
        },
    }

    async def start_database():
        await init_db()
        await close_db()

    with MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=3000) as connection:
        db = connection[name]
        try:
            db.schema_proposals.insert_one({
                "proposal_id": "legacy-proposal", "status": "approved", "schema_definition": definition,
            })
            db.schemas.insert_one({
                "schema_id": "legacy-schema", "version": 1, "schema_definition": definition,
            })
            asyncio.run(start_database())
            marker = db.schema_migrations.find_one({"_id": SUPPORTED_WORK_MIGRATION})
            assert marker is not None
            proposal = db.schema_proposals.find_one({"proposal_id": "legacy-proposal"})
            assert proposal["status"] == "approved"
            approved = db.schemas.find_one({"schema_id": "legacy-schema"})
            for row in (proposal, approved):
                schema = row["schema_definition"]["json_schema"]
                assert schema["properties"]["power"]["minimum"] == 1
                assert schema["required"] == ["power", "supported_work"]
                assert schema["properties"]["supported_work"]["items"]["type"] == "string"
            asyncio.run(start_database())
            assert db.schema_migrations.find_one({"_id": SUPPORTED_WORK_MIGRATION}) == marker
            assert db.schemas.find_one({"schema_id": "legacy-schema"}) == approved
        finally:
            connection.drop_database(name)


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
            assert "supported_work" in result.json()["required"]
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

