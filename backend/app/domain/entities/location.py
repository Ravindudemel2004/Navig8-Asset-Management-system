"""Domain entity: Location (self-referencing tree)."""

from __future__ import annotations


class Location:
    """A hierarchical location: faculty -> department -> building -> room."""

    def __init__(
        self, location_id: str, name: str, kind: str, parent_id: str | None = None
    ) -> None:
        self.location_id = location_id
        self.name = name
        self.kind = kind
        self.parent_id = parent_id


__all__ = ["Location"]
