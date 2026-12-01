"""SQL implementation of the AssetType repository port."""

from __future__ import annotations

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.entities.asset_type import AssetType
from app.domain.interfaces.asset_type_repository import AssetTypeRepository
from app.infrastructure.db.models import AssetTypeOrm
from app.infrastructure.db.repositories.base import EntityStore


class SqlAssetTypeRepository(AssetTypeRepository):
    def __init__(self, session: AsyncSession) -> None:
        self.store = EntityStore(session, AssetTypeOrm, AssetType)
        self.session = session

    async def add(self, asset_type: AssetType) -> AssetType:
        return await self.store.save(asset_type)

    async def get(self, asset_type_id: str) -> AssetType | None:
        return await self.store.get(asset_type_id)

    async def get_by_code(self, code: str) -> AssetType | None:
        row = await self.session.scalar(select(AssetTypeOrm).where(AssetTypeOrm.code == code))
        return self.store.decode(row) if row else None

    async def update(self, asset_type: AssetType) -> AssetType:
        return await self.store.save(asset_type, update=True)

    async def delete(self, asset_type_id: str) -> None:
        await self.session.execute(delete(AssetTypeOrm).where(AssetTypeOrm.id == asset_type_id))

    async def list_all(
        self,
        bookable: bool | None = None,
        status: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[AssetType], int]:
        stmt = select(AssetTypeOrm).order_by(AssetTypeOrm.id)
        if bookable is not None:
            stmt = stmt.where(AssetTypeOrm.bookable == bookable)
        if status:
            stmt = stmt.where(AssetTypeOrm.status == status)
        return await self.store.page(stmt, limit, offset)


__all__ = ["SqlAssetTypeRepository"]
