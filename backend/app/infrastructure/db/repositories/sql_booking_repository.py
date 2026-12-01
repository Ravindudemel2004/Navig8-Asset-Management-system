"""SQL implementation of the Booking repository port."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.entities.booking import Booking
from app.domain.interfaces.booking_repository import BookingRepository
from app.infrastructure.db.models import BookingOrm
from app.infrastructure.db.repositories.base import EntityStore


class SqlBookingRepository(BookingRepository):
    def __init__(self, session: AsyncSession) -> None:
        self.store = EntityStore(session, BookingOrm, Booking)
        self.session = session

    async def add(self, booking: Booking) -> Booking:
        return await self.store.save(booking)

    async def get(self, booking_id: str) -> Booking | None:
        return await self.store.get(booking_id)

    async def update(self, booking: Booking) -> Booking:
        return await self.store.save(booking, update=True)

    async def find_overlapping(
        self,
        asset_id: str,
        start_at: datetime,
        end_at: datetime,
        exclude_booking_id: str | None = None,
        statuses: set[str] | None = None,
    ) -> list[Booking]:
        stmt = select(BookingOrm).where(
            BookingOrm.asset_id == asset_id,
            BookingOrm.start_at < end_at,
            BookingOrm.end_at > start_at,
            BookingOrm.status.in_(
                statuses if statuses is not None else {"PENDING", "APPROVED", "NEGOTIATING"}
            ),
        )
        if exclude_booking_id:
            stmt = stmt.where(BookingOrm.booking_id != exclude_booking_id)
        return [self.store.decode(row) for row in await self.session.scalars(stmt)]

    async def list_for_user(
        self, user_id: str, limit: int = 50, offset: int = 0
    ) -> tuple[list[Booking], int]:
        return await self.store.page(
            select(BookingOrm).where(BookingOrm.user_id == user_id).order_by(BookingOrm.start_at),
            limit,
            offset,
        )

    async def list_all(
        self, status: str | None = None, limit: int = 50, offset: int = 0
    ) -> tuple[list[Booking], int]:
        stmt = select(BookingOrm).order_by(BookingOrm.start_at)
        if status:
            stmt = stmt.where(BookingOrm.status == status)
        return await self.store.page(stmt, limit, offset)


__all__ = ["SqlBookingRepository"]
