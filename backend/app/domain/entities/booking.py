"""Domain entity: Booking."""

from __future__ import annotations

from datetime import datetime
from enum import StrEnum


class BookingStatus(StrEnum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    NEGOTIATING = "NEGOTIATING"
    REJECTED = "REJECTED"
    CANCELLED = "CANCELLED"


class Booking:
    """A booking request for labs, lab instruments, lecture halls."""

    def __init__(
        self,
        booking_id: str,
        asset_id: str,
        user_id: str,
        start_at: datetime,
        end_at: datetime,
        purpose: str,
        status: BookingStatus = BookingStatus.PENDING,
        created_at: datetime | None = None,
    ) -> None:
        self.booking_id = booking_id
        self.asset_id = asset_id
        self.user_id = user_id
        self.start_at = start_at
        self.end_at = end_at
        self.purpose = purpose
        self.status = status
        self.created_at = created_at


__all__ = ["Booking", "BookingStatus"]
