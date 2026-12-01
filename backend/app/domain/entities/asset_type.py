"""Domain entity: AssetType."""

from __future__ import annotations

from datetime import datetime
from typing import Any


class AssetTypeDraft:
    """Draft asset type assembled by the JsonSchemaMapper before registration."""

    def __init__(
        self,
        code: str,
        name: str,
        description: str,
        attributes: list[dict[str, Any]],
        source_schema_id: str,
        source_schema_version: str | int,
        json_schema_snapshot: dict[str, Any],
        bookable: bool = False,
        searchable: bool = True,
        tags: list[str] | None = None,
        services: list[str] | None = None,
    ) -> None:
        self.code = code
        self.name = name
        self.description = description
        self.attributes = attributes
        self.source_schema_id = source_schema_id
        self.source_schema_version = source_schema_version
        self.json_schema_snapshot = json_schema_snapshot
        self.bookable = bookable
        self.searchable = searchable
        self.tags = tags or []
        self.services = services or []


class AssetType:
    """A registered asset type with versioned source provenance."""

    def __init__(
        self,
        id: str,
        code: str,
        name: str,
        version: int,
        status: str = "active",
        bookable: bool = False,
        source_schema_id: str | None = None,
        source_schema_version: str | None = None,
        json_schema_snapshot: dict[str, Any] | None = None,
        created_at: datetime | None = None,
        created_by: str | None = None,
        created_at_raw: datetime | None = None,
    ) -> None:
        self.id = id
        self.code = code
        self.name = name
        self.version = version
        self.status = status
        self.bookable = bookable
        self.source_schema_id = source_schema_id
        self.source_schema_version = source_schema_version
        self.json_schema_snapshot = json_schema_snapshot
        self.created_at = created_at or created_at_raw
        self.created_by = created_by


__all__ = ["AssetType", "AssetTypeDraft"]
