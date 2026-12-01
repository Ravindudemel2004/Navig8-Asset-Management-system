from typing import Any
from uuid import uuid4

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.v1.storage import Admin, Database, commit
from app.core.config import get_settings
from app.domain.entities.asset_type import AssetTypeDraft
from app.domain.json_schema_mapper import JsonSchemaMapper
from app.infrastructure.db.models import AssetTypeOrm, AttributeDefinitionOrm, SchemaImportLogOrm
from app.infrastructure.gateways.http_schema_generator_gateway import (
    HttpSchemaGeneratorGateway,
    SchemaGeneratorNotFoundError,
    SchemaGeneratorUnavailableError,
)

router = APIRouter(prefix="/schema-import", tags=["Schema import"])


class ImportOptions(BaseModel):
    bookable: bool = True


@router.get("/schemas")
async def approved(admin: Admin) -> list[dict[str, Any]]:
    try:
        rows = await HttpSchemaGeneratorGateway(
            get_settings(), admin_id=admin.user_id
        ).list_approved()
    except SchemaGeneratorUnavailableError as exc:
        raise HTTPException(503, "Schema generator unavailable") from exc
    return [
        {"id": r["schema_id"], "title": r["property_name"], "approvedAt": r["approved_at"]}
        for r in rows
    ]


@router.delete("/schemas/{key}", status_code=204)
async def remove_approved(key: str, admin: Admin) -> None:
    gateway = HttpSchemaGeneratorGateway(get_settings(), admin_id=admin.user_id)
    try:
        await gateway.remove_approved_schema(key)
    except SchemaGeneratorUnavailableError as exc:
        raise HTTPException(503, "Unable to remove approved schema") from exc


async def load_draft(key: str, admin_id: str) -> tuple[AssetTypeDraft, list[str]]:
    try:
        schema = await HttpSchemaGeneratorGateway(get_settings(), admin_id=admin_id).export_schema(
            key
        )
    except SchemaGeneratorNotFoundError as exc:
        raise HTTPException(404, "Approved schema not found") from exc
    except SchemaGeneratorUnavailableError as exc:
        raise HTTPException(503, "Unable to retrieve approved schema") from exc
    mapper = JsonSchemaMapper()
    return mapper.to_draft(schema, key), mapper.warnings


async def import_schema_as_type(db: Database, key: str, bookable: bool, admin: Admin) -> str:
    """Import an approved generator schema into the main system as an asset type.

    Returns the asset type id. Idempotent for a given source schema id.
    """
    existing = await db.scalar(select(AssetTypeOrm).where(AssetTypeOrm.source_schema_id == key))
    if existing:
        return existing.id
    draft, warnings = await load_draft(key, admin.user_id)
    row = AssetTypeOrm(
        id=uuid4().hex,
        code=draft.code,
        name=draft.name,
        source_schema_id=key,
        source_schema_version=str(draft.source_schema_version),
        json_schema_snapshot=draft.json_schema_snapshot,
        bookable=bookable,
        created_by=admin.user_id,
    )
    db.add(row)

    try:
        await db.flush()
    except IntegrityError as exc:
        await db.rollback()
        existing = await db.scalar(select(AssetTypeOrm).where(AssetTypeOrm.source_schema_id == key))
        if existing:
            return existing.id
        raise HTTPException(409, "An asset type already uses this schema code") from exc
    db.add_all([AttributeDefinitionOrm(asset_type_id=row.id, **a) for a in draft.attributes])
    db.add(
        SchemaImportLogOrm(
            log_id=uuid4().hex,
            source_schema_id=key,
            imported_by=admin.user_id,
            mapping_notes="\n".join(warnings),
        )
    )
    await commit(db)
    return row.id


@router.get("/{key}/preview")
async def preview(key: str, admin: Admin) -> dict[str, Any]:
    draft, warnings = await load_draft(key, admin.user_id)
    return {
        "schemaId": key,
        "draft": {
            "name": draft.name,
            "attributes": [dict(a, type=a["data_type"]) for a in draft.attributes],
        },
        "warnings": warnings,
    }


@router.post("/{key}/import")
async def import_type(key: str, data: ImportOptions, db: Database, admin: Admin) -> dict[str, Any]:
    return {"assetTypeId": await import_schema_as_type(db, key, data.bookable, admin)}
