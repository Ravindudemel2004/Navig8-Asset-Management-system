"""Domain entity: Asset."""

from __future__ import annotations

from datetime import datetime
from typing import Any


class Asset:
    """A physical or virtual facility asset with JSONB attributes."""

    def __init__(
        self,
        id: str,
        name: str,
        asset_type_id: str,
        location_id: str | None = None,
        status: str = "active",
        attributes: dict[str, Any] | None = None,
        tags: list[str] | None = None,
        created_at: datetime | None = None,
        created_by: str | None = None,
    ) -> None:
        self.id = id
        self.name = name
        self.asset_type_id = asset_type_id
        self.location_id = location_id
        self.status = status
        self.attributes = dict(attributes or {})
        self.tags = list(tags or [])
        self.created_at = created_at
        self.created_by = created_by


__all__ = ["Asset"]
