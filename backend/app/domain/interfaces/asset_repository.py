"""Asset repository port."""

from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import Iterable

from app.domain.entities.asset import Asset


class AssetRepository(ABC):
    """Port for asset persistence and search."""

    @abstractmethod
    async def add(self, asset: Asset) -> Asset:
        """Persist a new asset."""
        ...

    @abstractmethod
    async def get(self, asset_id: str) -> Asset | None:
        """Fetch an asset by id."""
        ...

    @abstractmethod
    async def update(self, asset: Asset) -> Asset:
        """Update an asset."""
        ...

    @abstractmethod
    async def delete(self, asset_id: str) -> None:
        """Delete an asset."""
        ...

    @abstractmethod
    async def list_by_type(self, asset_type_id: str) -> list[Asset]:
        """List assets of a type."""
        ...

    @abstractmethod
    async def search(
        self,
        query: str | None,
        tags: Iterable[str] | None,
        asset_type_id: str | None,
        location_id: str | None,
        available_only: bool = False,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[Asset], int]:
        """Search assets with filters."""
        ...


__all__ = ["AssetRepository"]
