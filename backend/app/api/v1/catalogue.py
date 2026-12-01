from collections.abc import Sequence
from pathlib import Path
from typing import Annotated, Any, Literal
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, or_, select

from app.api.v1.storage import Admin, Database, commit, required
from app.core.config import get_settings
from app.core.deps import CurrentUser, get_current_user
from app.domain.asset_work import SUPPORTED_WORK, normalize_supported_work, supported_work_defaults
from app.domain.entities.attribute_definition import AttributeDefinition
from app.domain.rules.attribute_validator import AttributeValidator
from app.infrastructure.db.asset_search import match_assets
from app.infrastructure.db.models import (
    AssetOrm,
    AssetTagOrm,
    AssetTypeOrm,
    AttributeDefinitionOrm,
    LocationOrm,
    ServiceOfferingOrm,
    TagOrm,
)
from app.services.location_service import (
    LocationKind,
    location_view,
    lock_locations,
    require_room,
    rooms_in_location,
    set_location,
)

router = APIRouter(tags=["Catalogue"])
Status = Literal["available", "maintenance", "retired"]
ALLOWED_IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
IMPORT_MANAGED_ATTRIBUTES = frozenset({"property_id", "name", "location"})


class Named(BaseModel):
    name: str = Field(min_length=1, max_length=200)


class LocationInput(Named):
    kind: LocationKind
    parentId: str | None = None


class LocationPatch(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=200)
    kind: LocationKind | None = None
    parentId: str | None = None


class Attribute(BaseModel):
    key: str = Field(min_length=1, max_length=100)
    label: str = Field(min_length=1, max_length=200)
    type: Literal["string", "number", "integer", "date", "enum", "boolean", "array", "object"]
    required: bool = False
    options: list[str] | None = None
    unit: str | None = None


class TypeInput(Named):
    bookable: bool = True
    attributes: list[Attribute] = []


class TypePatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    bookable: bool | None = None
    attributes: list[Attribute] | None = None


class AssetInput(Named):
    typeId: str
    locationId: str | None = None
    tags: list[str] = []
    status: Status = "available"
    attributes: dict[str, Any] = {}


class AssetPatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    typeId: str | None = None
    locationId: str | None = None
    tags: list[str] | None = None
    status: Status | None = None
    attributes: dict[str, Any] | None = None


class SupportedWorkInput(BaseModel):
    tasks: list[str]


async def definitions(db: Database, type_id: str) -> Sequence[AttributeDefinitionOrm]:
    return (
        await db.scalars(
            select(AttributeDefinitionOrm)
            .where(AttributeDefinitionOrm.asset_type_id == type_id)
            .order_by(AttributeDefinitionOrm.id)
        )
    ).all()


def add_definitions(db: Database, type_id: str, attrs: list[Attribute]) -> None:
    for a in attrs:
        db.add(
            AttributeDefinitionOrm(
                asset_type_id=type_id,
                key=a.key,
                label=a.label,
                data_type="string" if a.type == "enum" else a.type,
                required=a.required,
                unit=a.unit,
                enum_values=a.options,
            )
        )


async def type_view(db: Database, row: AssetTypeOrm) -> dict[str, Any]:
    return {
        "id": row.id,
        "name": row.name,
        "version": row.version,
        "bookable": row.bookable,
        "createdAt": row.created_at,
        "attributes": [
            {
                "key": a.key,
                "label": a.label,
                "type": "enum" if a.enum_values else a.data_type,
                "required": a.required,
                "unit": a.unit,
                "options": a.enum_values,
                "managed": is_import_managed(row, a),
                **(
                    {"default": supported_work_defaults(row.json_schema_snapshot)}
                    if a.key == SUPPORTED_WORK
                    else {}
                ),
            }
            for a in await definitions(db, row.id)
        ],
    }


def is_import_managed(asset_type: AssetTypeOrm, attribute: AttributeDefinitionOrm) -> bool:
    return (
        asset_type.source_schema_id is not None
        and attribute.key in IMPORT_MANAGED_ATTRIBUTES
        and attribute.data_type == "string"
        and attribute.enum_values is None
    )


@router.get("/asset-types")
async def types(db: Database) -> list[dict[str, Any]]:
    return [
        await type_view(db, r)
        for r in await db.scalars(select(AssetTypeOrm).order_by(AssetTypeOrm.name))
    ]


@router.get("/asset-types/{key}")
async def get_type(key: str, db: Database) -> dict[str, Any]:
    return await type_view(db, await required(db, AssetTypeOrm, key))


@router.post("/asset-types", status_code=201)
async def new_type(data: TypeInput, db: Database, admin: Admin) -> dict[str, Any]:
    row = AssetTypeOrm(
        id=uuid4().hex,
        code=uuid4().hex,
        name=data.name,
        bookable=data.bookable,
        created_by=admin.user_id,
    )
    db.add(row)
    await db.flush()
    add_definitions(db, row.id, data.attributes)
    await commit(db)
    return await type_view(db, row)


@router.patch("/asset-types/{key}")
async def patch_type(key: str, data: TypePatch, db: Database, admin: Admin) -> dict[str, Any]:
    row = await required(db, AssetTypeOrm, key, True)
    if data.name is not None:
        row.name = data.name
    if data.bookable is not None:
        row.bookable = data.bookable
    if data.attributes is not None:
        await db.execute(
            delete(AttributeDefinitionOrm).where(AttributeDefinitionOrm.asset_type_id == key)
        )
        add_definitions(db, key, data.attributes)
    row.version += 1
    await commit(db)
    return await type_view(db, row)


@router.delete("/asset-types/{key}", status_code=204)
async def remove_type(key: str, db: Database, admin: Admin) -> None:
    row = await required(db, AssetTypeOrm, key, True)
    in_use = await db.scalar(select(AssetOrm.id).where(AssetOrm.asset_type_id == key).limit(1))
    if in_use is not None:
        raise HTTPException(409, "This asset type is still in use by existing assets.")

    await db.execute(
        delete(AttributeDefinitionOrm).where(AttributeDefinitionOrm.asset_type_id == key)
    )
    await db.execute(delete(ServiceOfferingOrm).where(ServiceOfferingOrm.asset_type_id == key))
    await db.delete(row)
    await commit(db)


async def asset_view(db: Database, row: AssetOrm, tags: list[str] | None = None) -> dict[str, Any]:
    if tags is None:
        tags = list(
            await db.scalars(
                select(AssetTagOrm.tag_id)
                .where(AssetTagOrm.asset_id == row.id)
                .order_by(AssetTagOrm.tag_id)
            )
        )
    return {
        "id": row.id,
        "name": row.name,
        "typeId": row.asset_type_id,
        "locationId": row.location_id,
        "attributes": row.attributes or {},
        "photoUrl": row.photo_url,
        "status": "available" if row.status == "active" else row.status,
        "tags": tags,
        "createdAt": row.created_at,
    }


@router.get("/assets")
async def search(
    db: Database,
    viewer: Annotated[CurrentUser | None, Depends(get_current_user)],
    query: str = Query("", max_length=200),
    typeId: str = "",
    locationId: str = "",
    status: Status | None = None,
    tags: list[str] = Query(default=[]),
    page: int = Query(1, ge=1),
    pageSize: int = Query(50, ge=1, le=200),
) -> dict[str, Any]:
    stmt = select(AssetOrm)
    query = " ".join(query.split())
    if query:
        if viewer and viewer.has_role("admin"):
            stmt = stmt.where(AssetOrm.name.icontains(query, autoescape=True))
        else:
            stmt = match_assets(stmt, query, indexed=db.get_bind().dialect.name == "postgresql")
    if typeId:
        stmt = stmt.where(AssetOrm.asset_type_id == typeId)
    if locationId:
        stmt = stmt.where(
            or_(
                AssetOrm.location_id == locationId,
                AssetOrm.location_id.in_(rooms_in_location(locationId)),
            )
        )
    if status:
        stmt = stmt.where(
            AssetOrm.status.in_(("active", "available") if status == "available" else (status,))
        )
    for tag in tags:
        stmt = stmt.where(
            AssetOrm.id.in_(select(AssetTagOrm.asset_id).where(AssetTagOrm.tag_id == tag))
        )
    count = await db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery())) or 0
    rows = list(
        await db.scalars(
            stmt.order_by(AssetOrm.name, AssetOrm.id).offset((page - 1) * pageSize).limit(pageSize)
        )
    )
    tags_by_asset: dict[str, list[str]] = {row.id: [] for row in rows}
    if rows:
        pairs = await db.execute(
            select(AssetTagOrm.asset_id, AssetTagOrm.tag_id)
            .where(AssetTagOrm.asset_id.in_(tags_by_asset))
            .order_by(AssetTagOrm.tag_id)
        )
        for asset_id, tag_id in pairs:
            tags_by_asset[asset_id].append(tag_id)
    return {
        "assets": [await asset_view(db, row, tags_by_asset[row.id]) for row in rows],
        "meta": {
            "total": count,
            "page": page,
            "pageSize": pageSize,
            "totalPages": (count + pageSize - 1) // pageSize,
        },
    }


@router.get("/assets/{key}")
async def get_asset(key: str, db: Database) -> dict[str, Any]:
    asset = await required(db, AssetOrm, key)
    result = await asset_view(db, asset)
    kind = await required(db, AssetTypeOrm, asset.asset_type_id)
    result["bookable"] = kind.bookable
    room = await db.get(LocationOrm, asset.location_id) if asset.location_id else None
    parent = await db.get(LocationOrm, room.parent_id) if room and room.parent_id else None
    result["location"] = location_view(room) if room else None
    result["department"] = location_view(parent) if parent and parent.kind == "department" else None
    return result


async def save_asset(db: Database, row: AssetOrm, data: AssetInput) -> dict[str, Any]:
    asset_type = await required(db, AssetTypeOrm, data.typeId)
    if row not in db or data.locationId != row.location_id:
        await require_room(db, data.locationId)
    attrs = await definitions(db, data.typeId)
    defs = {
        a.key: AttributeDefinition(
            a.key, a.label, a.data_type, a.required, enum_values=a.enum_values
        )
        for a in attrs
    }
    attributes = dict(data.attributes)
    work_definition = defs.get(SUPPORTED_WORK)
    if SUPPORTED_WORK in attributes or work_definition is not None:
        value = attributes.get(
            SUPPORTED_WORK, supported_work_defaults(asset_type.json_schema_snapshot)
        )
        attributes[SUPPORTED_WORK] = validated_work(
            value, required=work_definition is not None and work_definition.required
        )
    managed_values = {"property_id": row.id, "name": data.name}
    if data.locationId:
        place = await db.get(LocationOrm, data.locationId)
        if place:
            managed_values["location"] = place.name
    for attribute in attrs:
        if attribute.key in managed_values and is_import_managed(asset_type, attribute):
            attributes[attribute.key] = managed_values[attribute.key]
    errors = AttributeValidator(defs).validate(attributes)
    if errors:
        raise HTTPException(422, "; ".join(errors))
    for tag in set(data.tags):
        await required(db, TagOrm, tag)
    row.name, row.asset_type_id, row.location_id = data.name, data.typeId, data.locationId or None
    row.status, row.attributes = data.status, attributes
    db.add(row)
    await db.flush()
    await db.execute(delete(AssetTagOrm).where(AssetTagOrm.asset_id == row.id))
    db.add_all([AssetTagOrm(asset_id=row.id, tag_id=t) for t in set(data.tags)])
    await commit(db)
    return await asset_view(db, row)


def validated_work(value: object, *, required: bool) -> list[str]:
    try:
        tasks = normalize_supported_work(value)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    if required and not tasks:
        raise HTTPException(422, "Add at least one task this asset supports.")
    return tasks


@router.post("/assets", status_code=201)
async def new_asset(data: AssetInput, db: Database, admin: Admin) -> dict[str, Any]:
    return await save_asset(db, AssetOrm(id=uuid4().hex, created_by=admin.user_id), data)


@router.post("/assets/{key}/photo")
async def upload_asset_photo(
    key: str,
    db: Database,
    admin: Admin,
    file: UploadFile = File(...),
) -> dict[str, Any]:
    asset = await required(db, AssetOrm, key, True)
    settings = get_settings()
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in ALLOWED_IMAGE_SUFFIXES:
        raise HTTPException(422, "Unsupported image type; use jpg, jpeg, png, webp or gif")
    content = await file.read()
    if len(content) > settings.media_max_upload_mb * 1024 * 1024:
        raise HTTPException(413, "Image exceeds the maximum upload size")
    media_root = Path(settings.media_dir)
    media_root.mkdir(parents=True, exist_ok=True)
    file_name = f"asset-{asset.id}-{uuid4().hex}{suffix}"
    (media_root / file_name).write_bytes(content)
    asset.photo_url = f"{settings.media_url_prefix}/{file_name}"
    await commit(db)
    return await asset_view(db, asset)


@router.patch("/assets/{key}")
async def patch_asset(key: str, data: AssetPatch, db: Database, admin: Admin) -> dict[str, Any]:
    row = await required(db, AssetOrm, key, True)
    values = await asset_view(db, row)
    changes = data.model_dump(exclude_unset=True)
    if any(v is None for k, v in changes.items() if k != "locationId"):
        raise HTTPException(422, "Only locationId may be null")
    return await save_asset(db, row, AssetInput.model_validate(values | changes))


@router.patch("/assets/{key}/supported-work")
async def update_supported_work(
    key: str, data: SupportedWorkInput, db: Database, admin: Admin
) -> dict[str, Any]:
    row = await required(db, AssetOrm, key, True)
    work_required = any(
        attribute.key == SUPPORTED_WORK and attribute.required
        for attribute in await definitions(db, row.asset_type_id)
    )
    tasks = validated_work(data.tasks, required=work_required)
    row.attributes = {**(row.attributes or {}), SUPPORTED_WORK: tasks}
    await commit(db)
    return await asset_view(db, row)


@router.delete("/assets/{key}", status_code=204)
async def remove_asset(key: str, db: Database, admin: Admin) -> None:
    row = await required(db, AssetOrm, key, True)
    await db.execute(delete(AssetTagOrm).where(AssetTagOrm.asset_id == key))
    await db.delete(row)
    await commit(db)


@router.get("/locations")
async def locations(db: Database) -> list[dict[str, Any]]:
    return [
        location_view(row)
        for row in await db.scalars(
            select(LocationOrm).order_by(LocationOrm.name, LocationOrm.location_id)
        )
    ]


@router.post("/locations", status_code=201)
async def add_location(data: LocationInput, db: Database, admin: Admin) -> dict[str, Any]:
    row = LocationOrm(location_id=uuid4().hex)
    await set_location(
        db, row, await lock_locations(db), name=data.name, kind=data.kind, parent_id=data.parentId
    )
    db.add(row)
    await commit(db)
    return location_view(row)


@router.patch("/locations/{key}")
async def edit_location(
    key: str, data: LocationPatch, db: Database, admin: Admin
) -> dict[str, Any]:
    catalogue = await lock_locations(db)
    row = catalogue.get(key)
    if row is None:
        raise HTTPException(404, "Location not found.")
    await set_location(
        db,
        row,
        catalogue,
        name=data.name if data.name is not None else row.name,
        kind=data.kind or row.kind,
        parent_id=data.parentId if "parentId" in data.model_fields_set else row.parent_id,
    )
    await commit(db)
    return location_view(row)


@router.get("/tags")
async def tags(db: Database) -> list[dict[str, Any]]:
    return [
        {"id": r.tag_id, "name": r.label}
        for r in await db.scalars(select(TagOrm).order_by(TagOrm.label))
    ]


@router.post("/tags", status_code=201)
async def add_tag(data: Named, db: Database, admin: Admin) -> dict[str, Any]:
    if len(data.name) > 100:
        raise HTTPException(422, "Tag exceeds 100 characters")
    row = TagOrm(tag_id=uuid4().hex, label=data.name)
    db.add(row)
    await commit(db)
    return {"id": row.tag_id, "name": row.label}
