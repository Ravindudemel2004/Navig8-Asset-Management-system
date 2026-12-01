import asyncio
from collections.abc import AsyncIterator, Iterator
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import event
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.deps import get_session_dependency
from app.core.security import create_access_token
from app.infrastructure.db.models import Base
from app.main import create_app


@pytest.fixture()
def platform() -> Iterator[TestClient]:
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")

    @event.listens_for(engine.sync_engine, "connect")
    def enable_constraints(connection: Any, _record: Any) -> None:
        connection.execute("PRAGMA foreign_keys=ON")

    async def prepare() -> None:
        async with engine.begin() as connection:
            await connection.run_sync(Base.metadata.create_all)

    factory = async_sessionmaker(engine, expire_on_commit=False)

    async def database() -> AsyncIterator[AsyncSession]:
        async with factory() as session:
            yield session

    asyncio.run(prepare())
    app = create_app()
    app.dependency_overrides[get_session_dependency] = database
    with TestClient(app) as client:
        yield client
    asyncio.run(engine.dispose())


def test_catalogue_booking_lifecycle(platform: TestClient) -> None:
    api = "/api/v1"
    account = {"email": "student@example.edu", "password": "example-password"}
    assert platform.post(api + "/auth/register", json=account).status_code == 201
    assert platform.post(api + "/auth/register", json=account).status_code == 409
    login = platform.post(api + "/auth/login", json=account).json()
    student = {"Authorization": "Bearer " + login["token"]}
    admin = {"Authorization": "Bearer " + create_access_token("admin", roles=["admin"])}
    assert platform.get(api + "/auth/me", headers=student).json()["email"] == account["email"]
    assert platform.get(api + "/users", headers=student).status_code == 403
    assert platform.get(api + "/users", headers={"Authorization": "Bearer bad"}).status_code == 401
    kind = platform.post(
        api + "/asset-types",
        headers=admin,
        json={
            "name": "Lecture hall",
            "attributes": [{"key": "seats", "label": "Seats", "type": "integer", "required": True}],
        },
    ).json()
    asset: dict[str, Any] = {"name": "Hall A", "typeId": kind["id"]}
    assert platform.post(api + "/assets", headers=admin, json=asset).status_code == 422
    asset["attributes"] = {"seats": 100, "location": "Engineering Building"}
    created = platform.post(api + "/assets", headers=admin, json=asset)
    assert created.status_code == 201, created.text
    key = created.json()["id"]
    assert platform.get(api + "/assets", params={"query": "hall"}).json()["meta"]["total"] == 1
    start = datetime.now(UTC) + timedelta(days=1)
    slot = {
        "assetId": key,
        "start": start.isoformat(),
        "end": (start + timedelta(hours=1)).isoformat(),
        "purpose": "Engineering tutorial",
    }
    booking = platform.post(api + "/bookings", headers=student, json=slot)
    assert booking.status_code == 201, booking.text
    assert platform.get(api + "/bookings", headers=student).status_code == 403
    pending = platform.get(api + "/bookings", params={"status": "PENDING"}, headers=admin)
    assert pending.status_code == 200, pending.text
    details = pending.json()[0]
    assert details["id"] == booking.json()["id"]
    assert details["requesterEmail"] == account["email"]
    assert details["requesterRole"] == "student"
    assert details["assetTypeName"] == "Lecture hall"
    assert details["locationName"] == "Engineering Building"
    assert details["purpose"] == slot["purpose"]
    path = api + "/bookings/" + booking.json()["id"]
    assert platform.post(api + "/bookings", headers=student, json=slot).status_code == 409
    assert (
        platform.post(path + "/decision", headers=student, json={"decision": "APPROVE"}).status_code
        == 403
    )
    assert (
        platform.post(path + "/decision", headers=admin, json={"decision": "APPROVE"}).json()[
            "status"
        ]
        == "APPROVED"
    )
    own_booking = platform.get(api + "/bookings/mine", headers=student).json()[0]
    assert own_booking["assetName"] == "Hall A"
    assert "requesterEmail" not in own_booking
    assert (
        platform.get(api + "/reports/utilization", headers=admin).json()["rows"][0][
            "approvedBookings"
        ]
        == 1
    )
    assert platform.delete(api + "/assets/" + key, headers=admin).status_code == 409
    assert platform.post(path + "/cancel", headers=student).json()["status"] == "CANCELLED"
    assert platform.post(api + "/bookings", headers=student, json=slot).status_code == 201


def test_only_unused_asset_types_can_be_removed(platform: TestClient) -> None:
    admin = {"Authorization": "Bearer " + create_access_token("admin", roles=["admin"])}
    student = {"Authorization": "Bearer " + create_access_token("student", roles=["student"])}
    types = "/api/v1/asset-types"
    response = platform.post(
        types,
        headers=admin,
        json={
            "name": "Projector",
            "attributes": [{"key": "lumens", "label": "Lumens", "type": "integer"}],
        },
    )
    assert response.status_code == 201, response.text
    type_id = response.json()["id"]
    type_url = f"{types}/{type_id}"
    assert platform.delete(type_url, headers=student).status_code == 403

    asset = platform.post(
        "/api/v1/assets", headers=admin, json={"name": "Projector A", "typeId": type_id}
    )
    assert asset.status_code == 201, asset.text
    blocked = platform.delete(type_url, headers=admin)
    assert blocked.status_code == 409
    assert platform.get(type_url).json()["attributes"][0]["key"] == "lumens"

    asset_url = "/api/v1/assets/" + asset.json()["id"]
    assert platform.get(asset_url).status_code == 200
    assert platform.delete(asset_url, headers=admin).status_code == 204
    assert platform.delete(type_url, headers=admin).status_code == 204
    assert platform.get(type_url).status_code == 404


def test_schema_import_validates_assets(
    platform: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    from app.infrastructure.gateways.http_schema_generator_gateway import HttpSchemaGeneratorGateway

    async def export(self: HttpSchemaGeneratorGateway, key: str) -> dict[str, Any]:
        return {
            "title": "Microscope",
            "properties": {
                "magnification": {"type": "integer"},
                "property_id": {"type": "string"},
                "name": {"type": "string"},
            },
            "required": ["magnification", "property_id", "name"],
        }

    monkeypatch.setattr(HttpSchemaGeneratorGateway, "export_schema", export)
    admin = {"Authorization": "Bearer " + create_access_token("admin", roles=["admin"])}
    path = "/api/v1/schema-import/test-schema"
    preview = platform.get(path + "/preview", headers=admin)
    assert preview.json()["draft"]["attributes"][0]["required"]
    response = platform.post(path + "/import", headers=admin, json={})
    assert response.status_code == 200, response.text
    assert platform.post(path + "/import", headers=admin, json={}).json() == response.json()
    types = platform.get("/api/v1/asset-types").json()
    assert len(types) == 1
    assert {a["key"] for a in types[0]["attributes"] if a["managed"]} == {"property_id", "name"}
    asset: dict[str, Any] = {"name": "Scope", "typeId": response.json()["assetTypeId"]}
    assert platform.post("/api/v1/assets", json=asset, headers=admin).status_code == 422
    asset["attributes"] = {"magnification": 100}
    created = platform.post("/api/v1/assets", json=asset, headers=admin)
    assert created.status_code == 201, created.text
    record = created.json()
    assert record["attributes"] == {
        "magnification": 100,
        "property_id": record["id"],
        "name": "Scope",
    }
    updated = platform.patch(
        f"/api/v1/assets/{record['id']}", json={"name": "Scope 2"}, headers=admin
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["attributes"]["name"] == "Scope 2"
