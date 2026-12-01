from collections.abc import Callable
from typing import Generic, TypeVar

from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.db.models import Base

Row = TypeVar("Row", bound=Base)
Entity = TypeVar("Entity")


class EntityStore(Generic[Row, Entity]):
    """Map matching persisted fields between ORM rows and domain entities."""

    def __init__(
        self, session: AsyncSession, model: type[Row], entity: Callable[..., Entity]
    ) -> None:
        self.session = session
        self.model = model
        self.entity = entity

    def decode(self, row: Row) -> Entity:
        return self.entity(**{c.name: getattr(row, c.name) for c in self.model.__table__.columns})

    async def save(self, entity: Entity, update: bool = False) -> Entity:
        values = {
            c.name: getattr(entity, c.name)
            for c in self.model.__table__.columns
            if getattr(entity, c.name, None) is not None
        }
        row = self.model(**values)
        if update:
            key = self.model.__mapper__.primary_key[0].name
            existing = await self.session.get(self.model, values[key])
            if existing is None:
                raise LookupError(values[key])
            row = existing
            for column in self.model.__table__.columns:
                value = getattr(entity, column.name)
                if value is None and (
                    column.server_default is not None or column.name == "password_hash"
                ):
                    continue
                setattr(row, column.name, value)
        else:
            self.session.add(row)
        await self.session.flush()
        return self.decode(row)

    async def get(self, key: str) -> Entity | None:
        row = await self.session.get(self.model, key)
        return self.decode(row) if row else None

    async def page(self, stmt: Select[Row], limit: int, offset: int) -> tuple[list[Entity], int]:
        total = await self.session.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        rows = await self.session.scalars(stmt.limit(limit).offset(offset))
        return [self.decode(row) for row in rows], total
