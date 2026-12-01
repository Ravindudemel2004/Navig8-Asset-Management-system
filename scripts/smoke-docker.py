"""Check a fresh Docker stack. Creates disposable accounts in the target database."""

import json
import secrets
import subprocess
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


def call(base, path, *, payload=None, token=None, status=200):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    request = Request(
        base + path,
        data=None if payload is None else json.dumps(payload).encode(),
        headers=headers,
    )
    try:
        with urlopen(request, timeout=20) as response:
            assert response.status == status, (path, response.status)
            return json.load(response)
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
print("PostgreSQL migration and tables verified")
""")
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
print("MongoDB collections and unique indexes verified")
""")

    suffix = secrets.token_hex(5)
    student = {"email": f"smoke-student-{suffix}@example.edu", "password": secrets.token_urlsafe(20)}
    call(base, "/api/v1/auth/register", payload=student, status=201)
    login = call(base, "/api/v1/auth/login", payload=student)
    assert call(base, "/api/v1/auth/me", token=login["token"])["email"] == student["email"]
    call(base, "/api/v1/users", token=login["token"], status=403)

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
    print("Frontend proxy, student and admin sign-in, and signed generator requests verified")


if __name__ == "__main__":
    main()
