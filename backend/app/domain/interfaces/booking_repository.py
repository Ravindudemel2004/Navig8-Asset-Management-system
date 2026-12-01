"""Booking repository port."""

from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import datetime

from app.domain.entities.booking import Booking


class BookingRepository(ABC):
    """Port for booking persistence and overlap queries."""

    @abstractmethod
    async def add(self, booking: Booking) -> Booking:
        """Persist a new booking."""
        ...

    @abstractmethod
    async def get(self, booking_id: str) -> Booking | None:
        """Fetch a booking by id."""
        ...

    @abstractmethod
    async def update(self, booking: Booking) -> Booking:
        """Update a booking."""
        ...

    @abstractmethod
    async def find_overlapping(
        self,
        asset_id: str,
        start_at: datetime,
        end_at: datetime,
        exclude_booking_id: str | None = None,
        statuses: set[str] | None = None,
    ) -> list[Booking]:
        """Find overlapping bookings."""
        ...

    @abstractmethod
    async def list_for_user(
        self, user_id: str, limit: int = 50, offset: int = 0
    ) -> tuple[list[Booking], int]:
        """List bookings for a user."""
        ...

    @abstractmethod
    async def list_all(
        self, status: str | None = None, limit: int = 50, offset: int = 0
    ) -> tuple[list[Booking], int]:
        """List all bookings."""
        ...


__all__ = ["BookingRepository"]
