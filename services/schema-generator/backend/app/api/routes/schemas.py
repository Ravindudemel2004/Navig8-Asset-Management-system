from fastapi import APIRouter, Depends, Query, HTTPException
from typing import Optional
from app.api.dependencies import get_schema_service
from app.services import SchemaService
from app.schemas import ApprovedSchemaResponse, ListSchemasQuery, DashboardStatsResponse
from app.security import require_main_admin


router = APIRouter(prefix="", tags=["Approved Schemas"])


@router.get("", response_model=list[ApprovedSchemaResponse])
async def list_approved_schemas(
    property_name: Optional[str] = Query(None),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    service: SchemaService = Depends(get_schema_service),
    current_user: str = Depends(require_main_admin),
):
    schemas = await service.list_approved_schemas(
        property_name=property_name,
        limit=limit,
        offset=offset,
    )
    return schemas


@router.get("/{schema_id}", response_model=ApprovedSchemaResponse)
async def get_approved_schema(
    schema_id: str,
    service: SchemaService = Depends(get_schema_service),
    current_user: str = Depends(require_main_admin),
):
    schema = await service.get_approved_schema(schema_id)
    if not schema:
        raise HTTPException(status_code=404, detail="Schema not found")
    return schema


@router.get("/{schema_id}/versions", response_model=list[ApprovedSchemaResponse])
async def get_schema_versions(
    schema_id: str,
    service: SchemaService = Depends(get_schema_service),
    current_user: str = Depends(require_main_admin),
):
    versions = await service.get_schema_versions(schema_id)
    return versions


@router.delete("/{schema_id}", status_code=204)
async def remove_approved_schema(
    schema_id: str,
    service: SchemaService = Depends(get_schema_service),
    current_user: str = Depends(require_main_admin),
) -> None:
    await service.remove_approved_schema(schema_id, current_user)


@router.get("/{schema_id}/export")
async def export_schema_json(
    schema_id: str,
    service: SchemaService = Depends(get_schema_service),
    current_user: str = Depends(require_main_admin),
):
    json_schema = await service.export_schema_json(schema_id)
    if not json_schema:
        raise HTTPException(status_code=404, detail="Schema not found")
    return json_schema


@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
async def get_dashboard_stats(
    service: SchemaService = Depends(get_schema_service),
    current_user: str = Depends(require_main_admin),
):
    stats = await service.get_dashboard_stats()
    return stats


__all__ = ["router"]
