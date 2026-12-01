"""SQL implementation of the User repository port."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.entities.user import User
from app.domain.interfaces.user_repository import UserRepository
from app.infrastructure.db.models import UserOrm
from app.infrastructure.db.repositories.base import EntityStore


class SqlUserRepository(UserRepository):
    def __init__(self, session: AsyncSession) -> None:
        self.store = EntityStore(session, UserOrm, User)
        self.session = session

    async def add(self, user: User) -> User:
        return await self.store.save(user)

    async def get(self, user_id: str) -> User | None:
        return await self.store.get(user_id)

    async def get_by_email(self, email: str) -> User | None:
        row = await self.session.scalar(select(UserOrm).where(UserOrm.email == email.lower()))
        return self.store.decode(row) if row else None

    async def update(self, user: User) -> User:
        return await self.store.save(user, update=True)


__all__ = ["SqlUserRepository"]
