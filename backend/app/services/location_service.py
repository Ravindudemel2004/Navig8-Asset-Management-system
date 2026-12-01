"""Rules for the catalogue's department and room hierarchy."""

from typing import Any, Literal

from fastapi import HTTPException
from sqlalchemy import Select, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.db.models import AssetOrm, LocationOrm

LocationKind = Literal["department", "lab", "lecture_room", "study_room"]
ROOM_KINDS = frozenset({"lab", "lecture_room", "study_room"})


def location_view(row: LocationOrm) -> dict[str, Any]:
    return {"id": row.location_id, "name": row.name, "kind": row.kind, "parentId": row.parent_id}


async def lock_locations(db: AsyncSession) -> dict[str, LocationOrm]:
    rows = await db.scalars(select(LocationOrm).order_by(LocationOrm.location_id).with_for_update())
    return {row.location_id: row for row in rows}


async def set_location(
    db: AsyncSession,
    row: LocationOrm,
    locations: dict[str, LocationOrm],
    *,
    name: str,
    kind: str,
    parent_id: str | None,
) -> None:
    name = name.strip()
    if not name:
        raise HTTPException(422, "Enter a location name.")
    if kind == "department":
        if parent_id is not None:
            raise HTTPException(422, "Departments cannot have a parent location.")
        if await db.scalar(
            select(AssetOrm.id).where(AssetOrm.location_id == row.location_id).limit(1)
        ):
            raise HTTPException(409, "Move this location's assets to a room first.")
    elif kind in ROOM_KINDS:
        parent = locations.get(parent_id or "")
        if parent is None or parent.kind != "department" or parent.location_id == row.location_id:
            raise HTTPException(422, "Select a department for this room.")
        if any(child.parent_id == row.location_id for child in locations.values()):
            raise HTTPException(409, "Move this department's rooms before changing its kind.")
    else:
        raise HTTPException(422, "Choose a department or room type.")
    row.name, row.kind, row.parent_id = name, kind, parent_id


async def require_room(db: AsyncSession, location_id: str | None) -> None:
    room = await db.get(LocationOrm, location_id, with_for_update=True) if location_id else None
    if room is None or room.kind not in ROOM_KINDS or not room.parent_id:
        raise HTTPException(422, "Select a lab, lecture room, or study room.")
    parent = await db.get(LocationOrm, room.parent_id)
    if parent is None or parent.kind != "department":
        raise HTTPException(422, "The room must belong to a department.")


def rooms_in_location(location_id: str) -> Select[str]:
    return select(LocationOrm.location_id).where(LocationOrm.parent_id == location_id)
