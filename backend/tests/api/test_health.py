"""Tests for the Phase 1 scaffold endpoints."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import create_app


def test_health_endpoint() -> None:
    with TestClient(create_app()) as tc:
        response = tc.get("/health")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}


def test_root_endpoint() -> None:
    with TestClient(create_app()) as tc:
        response = tc.get("/")
        assert response.status_code == 200
        body = response.json()
        assert body["service"] == "Navig8 EFac API"


def test_openapi_spec_exists() -> None:
    with TestClient(create_app()) as tc:
        response = tc.get("/openapi.json")
        assert response.status_code == 200
        spec = response.json()
        assert spec["info"]["title"] == "Navig8 EFac"
        paths = spec["paths"]
        assert "/health" in paths
        assert "/" in paths


__all__ = ["test_health_endpoint", "test_root_endpoint", "test_openapi_spec_exists"]
