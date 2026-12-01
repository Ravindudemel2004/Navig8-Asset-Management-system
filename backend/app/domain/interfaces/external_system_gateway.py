"""External system gateway port."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any


class ExternalSystemGateway(ABC):
    """Port for third-party booking systems (gym, auditorium, library, ...)."""

    @abstractmethod
    async def request_access(
        self, *, asset_id: str, start_at: str, end_at: str, purpose: str, user_id: str
    ) -> dict[str, Any]:
        """Request access to an external resource."""
        ...

    @abstractmethod
    async def get_access_link(self, asset_id: str, user_id: str) -> dict[str, Any] | None:
        """Return an access link for an external resource."""
        ...


__all__ = ["ExternalSystemGateway"]
