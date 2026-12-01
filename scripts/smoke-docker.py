"""Check a disposable Docker stack using fixture accounts, schemas, and assets."""

import json
import secrets
import subprocess
from datetime import UTC, datetime, timedelta
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
COMPOSE = ["docker", "compose", "--env-file", ".env.docker", "-f", "docker-compose.yml"]


def run_in(service: str, code: str) -> None:
    subprocess.run(
        [*COMPOSE, "exec", "-T", service, "python", "-"],
        input=code,
        text=True,
        cwd=ROOT,
        check=True,
    )


def call(base, path, *, payload=None, token=None, status=200, method=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    request = Request(
        base + path,
        data=None if payload is None else json.dumps(payload).encode(),
        headers=headers,
        method=method,
    )
    try:
        with urlopen(request, timeout=20) as response:
            assert response.status == status, (path, response.status)
            return None if response.status == 204 else json.load(response)
    except HTTPError as error:
        if error.code != status:
            raise AssertionError(f"{path} returned HTTP {error.code}, expected {status}") from error
        return None


def main() -> None:
    address = subprocess.check_output(
        [*COMPOSE, "port", "frontend", "80"], cwd=ROOT, text=True
    ).strip()
    base = "http://" + address
    with urlopen(base, timeout=10) as response:
        assert response.status == 200
        assert b'<div id="root"></div>' in response.read()

    run_in("backend", """
from alembic.config import Config
from alembic.script import ScriptDirectory
from sqlalchemy import create_engine, inspect, text
from app.core.config import get_settings
from app.infrastructure.db.models import Base

head = ScriptDirectory.from_config(Config("alembic.ini")).get_current_head()
with create_engine(get_settings().database_url).connect() as connection:
    assert connection.scalar(text("SELECT version_num FROM alembic_version")) == head
    inspector = inspect(connection)
    for table in Base.metadata.sorted_tables:
        columns = {column["name"] for column in inspector.get_columns(table.name)}
        assert set(table.columns.keys()) <= columns, table.name
    assert "ix_assets_name_work_search" in {index["name"] for index in inspector.get_indexes("assets")}
    assert connection.scalar(text(
        "SELECT count(*) FROM pg_trigger "
        "WHERE tgname IN ('catalogue_location_hierarchy', 'catalogue_asset_requires_room') "
        "AND NOT tgisinternal"
    )) == 2
print("PostgreSQL migration and tables verified")
""")
    run_in("backend", (ROOT / "backend/tests/postgres_upgrade_probe.py").read_text(encoding="utf-8"))
    run_in("schema-generator-backend", """
from pymongo import MongoClient
from app.config.settings import settings

with MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=3000) as client:
    assert client.admin.command("ping")["ok"] == 1
    assert settings.DB_NAME == "property_schemas"
    db = client[settings.DB_NAME]
    assert {"schema_proposals", "schemas", "audit_logs", "properties"} <= set(db.list_collection_names())
    assert db.schema_proposals.index_information()["proposal_id_1"]["unique"]
    assert db.schemas.index_information()["schema_id_1_version_1"]["unique"]
    assert db.schema_migrations.find_one({"_id": "supported-work-v1"}) is not None
print("MongoDB collections and unique indexes verified")
""")

    suffix = secrets.token_hex(5)
    student = {"email": f"smoke-student-{suffix}@example.edu", "password": secrets.token_urlsafe(20)}
    call(base, "/api/v1/auth/register", payload=student, status=201)
    login = call(base, "/api/v1/auth/login", payload=student)
    student_token = login["token"]
    assert call(base, "/api/v1/auth/me", token=student_token)["email"] == student["email"]
    call(base, "/api/v1/users", token=student_token, status=403)

    admin = {"email": f"smoke-admin-{suffix}@example.edu", "password": secrets.token_urlsafe(20)}
    run_in("backend", f"""
import asyncio
from app.manage import create_admin
asyncio.run(create_admin({admin["email"]!r}, {admin["password"]!r}))
""")
    token = call(base, "/api/v1/auth/login", payload=admin)["token"]
    users = call(base, "/api/v1/users", token=token)
    assert any(user["email"] == student["email"] and user["roles"] == ["student"] for user in users)
    assert isinstance(call(base, "/api/v1/schema-import/schemas", token=token), list)
    assert isinstance(call(base, "/api/v1/schema-generation/proposals", token=token), list)
    check_catalogue(base, token, student_token, suffix)


def check_catalogue(base, admin, student, suffix):
    schema_id = f"smoke-schema-{suffix}"
    schema_name = f"Smoke flow bench {suffix}"
    run_in("schema-generator-backend", f"""
from datetime import UTC, datetime
from pymongo import MongoClient
from app.config.settings import settings
from app.services.validation_service import ensure_supported_work

definition = ensure_supported_work({{
    "name": {schema_name!r}, "fields": [], "supported_work": ["Calibrate water sensors"]
}})
now = datetime.now(UTC)
with MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=3000) as mongo:
    mongo[settings.DB_NAME].schemas.insert_one({{
        "schema_id": {schema_id!r}, "version": 1, "property_name": {schema_name!r},
        "schema_definition": definition, "approved_by": "ci", "approved_at": now,
        "created_at": now, "updated_at": now,
    }})
""")
    preview = call(base, f"/api/v1/schema-import/{schema_id}/preview", token=admin)
    assert any(a["key"] == "supported_work" and a["required"] for a in preview["draft"]["attributes"])
    type_id = call(base, f"/api/v1/schema-import/{schema_id}/import", token=admin, payload={})["assetTypeId"]
    locations = "/api/v1/locations"
    department = {"name": f"Smoke Engineering {suffix}", "kind": "department"}
    call(base, locations, token=student, payload=department, status=403)
    department_id = call(base, locations, token=admin, payload=department, status=201)["id"]
    room = {"name": "Smoke Lab", "kind": "lab", "parentId": department_id}
    room_id = call(base, locations, token=admin, payload=room, status=201)["id"]
    assert any(row["id"] == room_id for row in call(base, locations, token=student))
    asset = {"typeId": type_id, "name": f"Smoke test rig {suffix}"}
    call(base, "/api/v1/assets", token=admin, payload=asset, status=422)
    created = call(base, "/api/v1/assets", token=admin, payload=asset | {"locationId": room_id}, status=201)
    assert created["attributes"]["supported_work"] == ["Calibrate water sensors"]
    asset_id = created["id"]
    detail = call(base, f"/api/v1/assets/{asset_id}", token=student)
    assert detail["location"]["id"] == room_id and detail["department"]["id"] == department_id
    assert any(row["id"] == asset_id for row in call(
        base, f"/api/v1/assets?query=calibrat+water+sensors&locationId={department_id}", token=student
    )["assets"])

    start = datetime.now(UTC) + timedelta(days=1)
    booking = call(base, "/api/v1/bookings", token=student, status=201, payload={
        "assetId": asset_id,
        "start": start.isoformat(),
        "end": (start + timedelta(hours=1)).isoformat(),
        "purpose": "Verify booking workflow",
    })
    assert call(base, "/api/v1/dashboard", token=admin)["bookingStatuses"]["PENDING"] > 0
    call(base, f"/api/v1/bookings/{booking['id']}/decision", token=admin, payload={"decision": "APPROVE"})
    report = call(base, "/api/v1/reports/utilization", token=admin)
    assert any(row["asset"] == asset["name"] and row["approvedBookings"] == 1 for row in report["rows"])
    call(base, f"/api/v1/schema-import/schemas/{schema_id}", token=admin, method="DELETE", status=204)
    assert all(row["id"] != schema_id for row in call(base, "/api/v1/schema-import/schemas", token=admin))
    assert call(base, f"/api/v1/assets/{asset_id}", token=student)["id"] == asset_id
    print("Schema import, room assignment, task search, booking analytics, and schema removal verified")


if __name__ == "__main__":
    main()
