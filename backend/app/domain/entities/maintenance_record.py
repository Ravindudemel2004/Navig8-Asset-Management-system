"""Domain entity: MaintenanceRecord."""

from __future__ import annotations

from datetime import datetime


class MaintenanceRecord:
    """Maintenance / calibration scheduling record."""

    def __init__(
        self,
        maintenance_id: str,
        asset_id: str,
        record_type: str,
        due_date: datetime,
        completed_at: datetime | None = None,
        notes: str | None = None,
    ) -> None:
        self.maintenance_id = maintenance_id
        self.asset_id = asset_id
        self.record_type = record_type
        self.due_date = due_date
        self.completed_at = completed_at
        self.notes = notes


__all__ = ["MaintenanceRecord"]
