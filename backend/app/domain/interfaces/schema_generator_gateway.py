"""Schema generator gateway port."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any


class SchemaGeneratorGateway(ABC):
    """Port for the external Property Schema Generator service."""

    @abstractmethod
    async def list_approved(self) -> list[dict[str, Any]]:
        """List approved schemas from the generator."""
        ...

    @abstractmethod
    async def export_schema(self, schema_id: str) -> dict[str, Any]:
        """Export a specific schema by id."""
        ...

    @abstractmethod
    async def remove_approved_schema(self, schema_id: str) -> None:
        """Remove a schema from the approved catalog."""
        ...

    @abstractmethod
    async def generate_proposal(
        self, property_name: str, created_by: str | None = None
    ) -> dict[str, Any]:
        """Generate a new schema proposal for the given property name."""
        ...

    @abstractmethod
    async def get_proposal(self, proposal_id: str) -> dict[str, Any] | None:
        """Get a schema proposal by id."""
        ...

    @abstractmethod
    async def list_proposals(self, status: str | None = None) -> list[dict[str, Any]]:
        """List schema proposals with optional status filter."""
        ...

    @abstractmethod
    async def approve_proposal(
        self, proposal_id: str, approved_by: str | None = None
    ) -> dict[str, Any]:
        """Approve a schema proposal."""
        ...

    @abstractmethod
    async def reject_proposal(
        self, proposal_id: str, reason: str, rejected_by: str | None = None
    ) -> dict[str, Any]:
        """Reject a schema proposal."""
        ...


__all__ = ["SchemaGeneratorGateway"]
