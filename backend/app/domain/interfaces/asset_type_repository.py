"""AssetType repository port."""

from __future__ import annotations

from abc import ABC, abstractmethod

from app.domain.entities.asset_type import AssetType


class AssetTypeRepository(ABC):
    """Port for asset type persistence."""

    @abstractmethod
    async def add(self, asset_type: AssetType) -> AssetType:
        """Persist a new asset type."""
        ...

    @abstractmethod
    async def get(self, asset_type_id: str) -> AssetType | None:
        """Fetch an asset type by id."""
        ...

    @abstractmethod
    async def get_by_code(self, code: str) -> AssetType | None:
        """Fetch an asset type by code."""
        ...

    @abstractmethod
    async def update(self, asset_type: AssetType) -> AssetType:
        """Update an asset type."""
        ...

    @abstractmethod
    async def delete(self, asset_type_id: str) -> None:
        """Delete an asset type."""
        ...

    @abstractmethod
    async def list_all(
        self,
        bookable: bool | None = None,
        status: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[AssetType], int]:
        """List asset types."""
        ...


__all__ = ["AssetTypeRepository"]
