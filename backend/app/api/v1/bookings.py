from datetime import UTC, datetime
from typing import Any, Literal
from uuid import uuid4

from fastapi import APIRouter, HTTPException
from pydantic import AwareDatetime, BaseModel, Field
from sqlalchemy import Select, func, select

from app.api.v1.storage import Admin, Database, Member, commit, required
from app.infrastructure.db.models import AssetOrm, AssetTypeOrm, BookingOrm, LocationOrm, UserOrm

router = APIRouter(tags=["Bookings"])
BOOKING_STATUSES = ("PENDING", "NEGOTIATING", "APPROVED", "REJECTED", "CANCELLED")


class RequestSlot(BaseModel):
    assetId: str
    start: AwareDatetime
    end: AwareDatetime
    purpose: str = ""


class Decision(BaseModel):
    decision: Literal["APPROVE", "REJECT", "NEGOTIATE"]
    proposedStart: AwareDatetime | None = None
    proposedEnd: AwareDatetime | None = None


class RequesterBookingStats(BaseModel):
    userId: str
    email: str | None
    role: str | None
    total: int = 0
    statuses: dict[str, int] = Field(default_factory=dict)


class DashboardStats(BaseModel):
    assets: int
    pending: int
    users: int
    totalBookings: int
    bookingStatuses: dict[str, int]
    requesterBookings: list[RequesterBookingStats]


async def check_slot(
    db: Database, asset_id: str, start: datetime, end: datetime, exclude: str = ""
) -> None:
    asset = await required(db, AssetOrm, asset_id, True)
    asset_type = await required(db, AssetTypeOrm, asset.asset_type_id)
    if asset.status not in ("active", "available") or not asset_type.bookable:
        raise HTTPException(409, "Asset is unavailable for booking")
    if start >= end or start < datetime.now(UTC):
        raise HTTPException(422, "Choose a future interval with the end after the start")
    conflict = await db.scalar(
        select(BookingOrm.booking_id)
        .where(
            BookingOrm.asset_id == asset_id,
            BookingOrm.booking_id != exclude,
            BookingOrm.status.in_(["PENDING", "APPROVED", "NEGOTIATING"]),
            BookingOrm.start_at < end,
            BookingOrm.end_at > start,
        )
        .limit(1)
    )
    if conflict:
        raise HTTPException(409, "The asset already has a booking during this interval")


def view(row: BookingOrm, name: str = "") -> dict[str, Any]:
    return {
        "id": row.booking_id,
        "assetId": row.asset_id,
        "assetName": name or row.asset_id,
        "userId": row.user_id,
        "start": row.start_at,
        "end": row.end_at,
        "status": row.status,
        "purpose": row.purpose,
        "createdAt": row.created_at,
    }


@router.post("/bookings", status_code=201)
async def request_slot(data: RequestSlot, db: Database, member: Member) -> dict[str, Any]:
    await check_slot(db, data.assetId, data.start, data.end)
    row = BookingOrm(
        booking_id=uuid4().hex,
        asset_id=data.assetId,
        user_id=member.user_id,
        start_at=data.start,
        end_at=data.end,
        purpose=data.purpose,
    )
    db.add(row)
    await commit(db)
    return view(row)


def booking_list() -> Select[BookingOrm, str]:
    return select(BookingOrm, AssetOrm.name).join(AssetOrm).order_by(BookingOrm.start_at.desc())


@router.get("/bookings/mine")
async def mine(db: Database, member: Member) -> list[dict[str, Any]]:
    rows = await db.execute(booking_list().where(BookingOrm.user_id == member.user_id))
    return [view(row, name) for row, name in rows]


@router.get("/bookings")
async def all_bookings(
    db: Database, admin: Admin, status: str | None = None
) -> list[dict[str, Any]]:
    stmt = (
        select(
            BookingOrm,
            AssetOrm.name,
            UserOrm.email,
            UserOrm.user_type,
            AssetTypeOrm.name,
            LocationOrm.name,
            AssetOrm.attributes["location"].as_string(),
        )
        .join(AssetOrm, BookingOrm.asset_id == AssetOrm.id)
        .outerjoin(UserOrm, BookingOrm.user_id == UserOrm.user_id)
        .outerjoin(AssetTypeOrm, AssetOrm.asset_type_id == AssetTypeOrm.id)
        .outerjoin(LocationOrm, AssetOrm.location_id == LocationOrm.location_id)
        .order_by(BookingOrm.start_at.desc())
    )
    if status:
        stmt = stmt.where(BookingOrm.status == status)
    return [
        view(row, asset_name)
        | {
            "requesterEmail": email,
            "requesterRole": role,
            "assetTypeName": asset_type,
            "locationName": location
            or (location_attribute if isinstance(location_attribute, str) else None),
        }
        for row, asset_name, email, role, asset_type, location, location_attribute in await db.execute(
            stmt
        )
    ]


@router.post("/bookings/{key}/cancel")
async def cancel(key: str, db: Database, member: Member) -> dict[str, Any]:
    row = await required(db, BookingOrm, key, True)
    if row.user_id != member.user_id:
        raise HTTPException(403, "Only the booking owner can cancel")
    if row.status not in ("PENDING", "NEGOTIATING", "APPROVED"):
        raise HTTPException(409, "Booking is already closed")
    row.status = "CANCELLED"
    await commit(db)
    return view(row)


@router.post("/bookings/{key}/decision")
async def decide(key: str, data: Decision, db: Database, admin: Admin) -> dict[str, Any]:
    row = await required(db, BookingOrm, key, True)
    if row.status not in ("PENDING", "NEGOTIATING"):
        raise HTTPException(409, "Booking has already been decided")
    if data.decision == "NEGOTIATE":
        if not data.proposedStart or not data.proposedEnd:
            raise HTTPException(422, "Select a proposed start and end")
        await check_slot(db, row.asset_id, data.proposedStart, data.proposedEnd, key)
        row.start_at, row.end_at = data.proposedStart, data.proposedEnd
    row.status = {"APPROVE": "APPROVED", "REJECT": "REJECTED", "NEGOTIATE": "NEGOTIATING"}[
        data.decision
    ]
    await commit(db)
    return view(row)


@router.get("/reports/{kind}")
async def report(
    kind: Literal["availability", "maintenance", "utilization"], db: Database, admin: Admin
) -> dict[str, Any]:
    stmt: Select[Any, Any]
    if kind == "utilization":
        stmt = (
            select(
                AssetOrm.name.label("asset"),
                func.count(BookingOrm.booking_id).label("approvedBookings"),
            )
            .outerjoin(
                BookingOrm, (BookingOrm.asset_id == AssetOrm.id) & (BookingOrm.status == "APPROVED")
            )
            .group_by(AssetOrm.id, AssetOrm.name)
        )
    else:
        stmt = select(AssetOrm.name.label("asset"), AssetOrm.status.label("status"))
        if kind == "maintenance":
            stmt = stmt.where(AssetOrm.status == "maintenance")
    return {
        "type": kind,
        "rows": [dict(r) for r in (await db.execute(stmt.order_by(AssetOrm.name))).mappings()],
    }


@router.get("/dashboard")
async def dashboard(db: Database, admin: Admin) -> DashboardStats:
    stmt = (
        select(
            BookingOrm.user_id,
            UserOrm.email,
            UserOrm.user_type,
            BookingOrm.status,
            func.count(BookingOrm.booking_id),
        )
        .select_from(BookingOrm)
        .outerjoin(UserOrm, BookingOrm.user_id == UserOrm.user_id)
        .group_by(BookingOrm.user_id, UserOrm.email, UserOrm.user_type, BookingOrm.status)
    )
    status_counts = dict.fromkeys(BOOKING_STATUSES, 0)
    requesters: dict[str, RequesterBookingStats] = {}
    for user_id, email, role, status, count in await db.execute(stmt):
        status_counts[status] = status_counts.get(status, 0) + count
        if user_id not in requesters:
            requesters[user_id] = RequesterBookingStats(userId=user_id, email=email, role=role)
        requester = requesters[user_id]
        requester.total += count
        requester.statuses[status] = count

    return DashboardStats(
        assets=await db.scalar(select(func.count()).select_from(AssetOrm)) or 0,
        users=await db.scalar(select(func.count()).select_from(UserOrm)) or 0,
        pending=status_counts["PENDING"],
        totalBookings=sum(status_counts.values()),
        bookingStatuses=status_counts,
        requesterBookings=sorted(
            requesters.values(), key=lambda row: (-row.total, row.email or row.userId, row.userId)
        ),
    )
