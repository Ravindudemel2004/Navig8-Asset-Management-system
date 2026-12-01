"""Test admin and student role access control."""

from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator, Iterator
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


def test_admin_can_access_users_endpoint(platform: TestClient) -> None:
    """Admin role can access /users endpoint."""
    admin_headers = {"Authorization": f"Bearer {create_access_token('admin', roles=['admin'])}"}
    resp = platform.get("/api/v1/users", headers=admin_headers)
    assert resp.status_code == 200


def test_student_cannot_access_users_endpoint(platform: TestClient) -> None:
    """Student role is forbidden from /users endpoint."""
    student_headers = {
        "Authorization": f"Bearer {create_access_token('student', roles=['student'])}"
    }
    resp = platform.get("/api/v1/users", headers=student_headers)
    assert resp.status_code == 403


def test_unauthenticated_cannot_access_users_endpoint(platform: TestClient) -> None:
    """Unauthenticated requests to /users return 401."""
    resp = platform.get("/api/v1/users")
    assert resp.status_code == 401


def test_student_can_register_and_login(platform: TestClient) -> None:
    """Student can register and receive token with student role."""
    api = "/api/v1"
    account = {"email": "student@example.edu", "password": "example-password"}

    resp = platform.post(api + "/auth/register", json=account)
    assert resp.status_code == 201

    login_resp = platform.post(api + "/auth/login", json=account).json()
    assert "token" in login_resp
    assert login_resp["user"]["roles"] == ["student"]


def test_admin_can_create_asset_type(platform: TestClient) -> None:
    """Admin can create asset types."""
    admin_headers = {"Authorization": f"Bearer {create_access_token('admin', roles=['admin'])}"}
    api = "/api/v1"

    resp = platform.post(
        api + "/asset-types",
        headers=admin_headers,
        json={
            "name": "Lecture hall",
            "attributes": [{"key": "seats", "label": "Seats", "type": "integer", "required": True}],
        },
    )
    assert resp.status_code == 201
    assert "id" in resp.json()


def test_student_cannot_create_asset_type(platform: TestClient) -> None:
    """Student cannot create asset types."""
    student_headers = {
        "Authorization": f"Bearer {create_access_token('student', roles=['student'])}"
    }
    api = "/api/v1"

    resp = platform.post(
        api + "/asset-types",
        headers=student_headers,
        json={
            "name": "Lecture hall",
            "attributes": [{"key": "seats", "label": "Seats", "type": "integer", "required": True}],
        },
    )
    assert resp.status_code == 403
