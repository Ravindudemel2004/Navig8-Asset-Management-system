"""HTTP adapter for the external Property Schema Generator REST API."""

from __future__ import annotations

import asyncio
from datetime import UTC, datetime, timedelta
from typing import Any, cast
from urllib.parse import quote

import httpx
import jwt

from app.core.config import Settings
from app.core.logging import get_logger
from app.domain.interfaces.schema_generator_gateway import SchemaGeneratorGateway

logger = get_logger("gateway.schema_generator")
AI_SCHEMA_TIMEOUT_SECONDS = 135


class SchemaGeneratorUnavailableError(RuntimeError):
    """Raised when the generator cannot be reached or authenticated."""


class SchemaGeneratorTimeoutError(SchemaGeneratorUnavailableError):
    """Raised when an AI operation exceeds its deadline."""


class SchemaGeneratorNotFoundError(SchemaGeneratorUnavailableError):
    """Raised when the generator no longer has the requested entry."""


class HttpSchemaGeneratorGateway(SchemaGeneratorGateway):
    """Call the generator on behalf of an authenticated main system admin."""

    def __init__(self, settings: Settings, *, admin_id: str) -> None:
        self._settings = settings
        self._admin_id = admin_id

    def _service_token(self) -> str:
        if len(self._settings.generator_secret_key.encode()) < 32:
            raise SchemaGeneratorUnavailableError("Generator signing key must be at least 32 bytes")
        return jwt.encode(
            {
                "sub": self._admin_id,
                "iss": "navig8-backend",
                "aud": "schema-generator",
                "exp": datetime.now(UTC) + timedelta(minutes=1),
            },
            self._settings.generator_secret_key,
            algorithm="HS256",
        )

    async def _request(
        self,
        method: str,
        path: str,
        *,
        json_body: dict[str, Any] | None = None,
        ai_request: bool = False,
    ) -> Any:
        timeout = (
            AI_SCHEMA_TIMEOUT_SECONDS
            if ai_request
            else self._settings.schema_generator_timeout_seconds
        )
        attempts = 1 if ai_request else self._settings.schema_generator_max_retries
        last_error: Exception | None = None

        async with httpx.AsyncClient(timeout=timeout) as client:
            for attempt in range(1, attempts + 1):
                try:
                    token = self._service_token()
                    kwargs: dict[str, Any] = {"headers": {"Authorization": f"Bearer {token}"}}
                    if json_body is not None:
                        kwargs["json"] = json_body
                    async with asyncio.timeout(timeout if ai_request else None):
                        response = await client.request(
                            method,
                            f"{self._settings.schema_generator_base_url}{path}",
                            **kwargs,
                        )
                    response.raise_for_status()
                    return None if response.status_code == 204 else response.json()
                except httpx.HTTPStatusError as exc:
                    if exc.response.status_code == 404:
                        raise SchemaGeneratorNotFoundError from exc
                    if ai_request and exc.response.status_code == 504:
                        raise SchemaGeneratorTimeoutError from exc
                    last_error = exc
                    if exc.response.status_code < 500:
                        break
                except (TimeoutError, httpx.TimeoutException) as exc:
                    if ai_request:
                        raise SchemaGeneratorTimeoutError from exc
                    last_error = exc
                except (httpx.HTTPError, KeyError, ValueError) as exc:
                    last_error = exc
                logger.warning(
                    "Schema generator request failed (attempt %s/%s): %s",
                    attempt,
                    attempts,
                    last_error,
                )

        raise SchemaGeneratorUnavailableError(f"Schema generator request failed: {last_error}")

    async def list_approved(self) -> list[dict[str, Any]]:
        schemas: list[dict[str, Any]] = []
        while True:
            batch = await self._request("GET", f"/schemas?limit=100&offset={len(schemas)}")
            if not isinstance(batch, list):
                raise SchemaGeneratorUnavailableError("Invalid generator response")
            schemas.extend(batch)
            if len(batch) < 100:
                return schemas

    async def export_schema(self, schema_id: str) -> dict[str, Any]:
        result = await self._request("GET", f"/schemas/{schema_id}/export")
        return result if isinstance(result, dict) else {}

    async def remove_approved_schema(self, schema_id: str) -> None:
        await self._request("DELETE", f"/schemas/{quote(schema_id, safe='')}")

    async def generate_proposal(
        self, property_name: str, created_by: str | None = None
    ) -> dict[str, Any]:
        """Generate a new schema proposal via AI for the given property name."""
        body = {"property_name": property_name}
        if created_by:
            body["created_by"] = created_by
        result = await self._request(
            "POST",
            "/generate",
            json_body=body,
            ai_request=True,
        )
        return cast(dict[str, Any], result)

    async def get_proposal(self, proposal_id: str) -> dict[str, Any] | None:
        result = await self._request("GET", f"/proposals/{proposal_id}")
        return result if isinstance(result, dict) else None

    async def update_proposal(self, proposal_id: str, schema: dict[str, Any]) -> dict[str, Any]:
        return cast(
            dict[str, Any],
            await self._request(
                "PUT", f"/proposals/{proposal_id}", json_body={"schema_definition": schema}
            ),
        )

    async def revise_proposal(self, proposal_id: str, instruction: str) -> dict[str, Any]:
        return cast(
            dict[str, Any],
            await self._request(
                "POST",
                f"/proposals/{proposal_id}/revise",
                json_body={"revision_instruction": instruction},
                ai_request=True,
            ),
        )

    async def list_proposals(self, status: str | None = None) -> list[dict[str, Any]]:
        path = "/proposals?limit=100"
        if status:
            path += f"&status={status}"
        result = await self._request("GET", path)
        return result if isinstance(result, list) else []

    async def approve_proposal(
        self, proposal_id: str, approved_by: str | None = None
    ) -> dict[str, Any]:
        body = {}
        if approved_by:
            body["approved_by"] = approved_by
        result = await self._request(
            "POST",
            f"/approvals/proposals/{proposal_id}/approve",
            json_body=body,
        )
        return cast(dict[str, Any], result)

    async def reject_proposal(
        self, proposal_id: str, reason: str, rejected_by: str | None = None
    ) -> dict[str, Any]:
        body = {"reason": reason}
        if rejected_by:
            body["rejected_by"] = rejected_by
        result = await self._request(
            "POST",
            f"/proposals/{proposal_id}/reject",
            json_body=body,
        )
        return cast(dict[str, Any], result)
