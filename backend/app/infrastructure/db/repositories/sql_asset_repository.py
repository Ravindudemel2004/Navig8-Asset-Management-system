"""SQL implementation of the Asset repository port."""

from __future__ import annotations

from collections.abc import Iterable

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.entities.asset import Asset
from app.domain.interfaces.asset_repository import AssetRepository
from app.infrastructure.db.models import AssetOrm, AssetTagOrm
from app.infrastructure.db.repositories.base import EntityStore


class SqlAssetRepository(AssetRepository):
    """Infrastructure adapter backed by SQLAlchemy + JSONB + GIN."""

    def __init__(self, session: AsyncSession) -> None:
        self.store = EntityStore(session, AssetOrm, Asset)
        self.session = session

    async def load_tags(self, asset: Asset) -> Asset:
        asset.tags = list(
            await self.session.scalars(
                select(AssetTagOrm.tag_id).where(AssetTagOrm.asset_id == asset.id)
            )
        )
        return asset

    async def save_tags(self, asset: Asset, tags: list[str]) -> Asset:
        await self.session.execute(delete(AssetTagOrm).where(AssetTagOrm.asset_id == asset.id))
        self.session.add_all([AssetTagOrm(asset_id=asset.id, tag_id=t) for t in set(tags)])
        await self.session.flush()
        return await self.load_tags(asset)

    async def add(self, asset: Asset) -> Asset:
        saved = await self.store.save(asset)
        return await self.save_tags(saved, asset.tags)

    async def get(self, asset_id: str) -> Asset | None:
        asset = await self.store.get(asset_id)
        return await self.load_tags(asset) if asset else None

    async def update(self, asset: Asset) -> Asset:
        saved = await self.store.save(asset, update=True)
        return await self.save_tags(saved, asset.tags)

    async def delete(self, asset_id: str) -> None:
        await self.session.execute(delete(AssetTagOrm).where(AssetTagOrm.asset_id == asset_id))
        await self.session.execute(delete(AssetOrm).where(AssetOrm.id == asset_id))

    async def list_by_type(self, asset_type_id: str) -> list[Asset]:
        rows = await self.session.scalars(
            select(AssetOrm).where(AssetOrm.asset_type_id == asset_type_id).order_by(AssetOrm.id)
        )
        return [await self.load_tags(self.store.decode(r)) for r in rows]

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
        stmt = select(AssetOrm).order_by(AssetOrm.id)
        if query:
            stmt = stmt.where(AssetOrm.name.icontains(query, autoescape=True))
        if asset_type_id:
            stmt = stmt.where(AssetOrm.asset_type_id == asset_type_id)
        if location_id:
            stmt = stmt.where(AssetOrm.location_id == location_id)
        if available_only:
            stmt = stmt.where(AssetOrm.status.in_(["active", "available"]))
        for tag in tags or []:
            stmt = stmt.where(
                AssetOrm.id.in_(select(AssetTagOrm.asset_id).where(AssetTagOrm.tag_id == tag))
            )
        assets, total = await self.store.page(stmt, limit, offset)
        return [await self.load_tags(a) for a in assets], total


__all__ = ["SqlAssetRepository"]
