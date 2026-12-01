"""Schema generation + approval + import endpoints.

Unifies the generator flow inside the main admin UI so an administrator can
type an asset name (e.g. "water"), generate a JSON schema proposal via the
schema-generator service, review it, approve/reject it, and finally import an
approved schema as an asset type into the main system.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field

from app.api.v1.imports import import_schema_as_type
from app.api.v1.storage import Admin, Database
from app.core.config import get_settings
from app.infrastructure.gateways.http_schema_generator_gateway import (
    HttpSchemaGeneratorGateway,
    SchemaGeneratorTimeoutError,
    SchemaGeneratorUnavailableError,
)

router = APIRouter(prefix="/schema-generation", tags=["Schema Generation"])


class GenerateSchemaRequest(BaseModel):
    property_name: str = Field(..., min_length=1, max_length=200)


class GenerateSchemaResponse(BaseModel):
    proposal_id: str
    schema_data: dict[str, Any] = Field(alias="schema", description="The JSON Schema")
    status: str

    model_config = ConfigDict(populate_by_name=True)


class SchemaProposal(BaseModel):
    proposal_id: str
    property_name: str
    schema_definition: dict[str, Any]
    status: str
    ai_provider: str
    ai_model: str
    created_by: str
    created_at: str
    updated_at: str


class RejectRequest(BaseModel):
    reason: str = Field(..., min_length=1, max_length=500)


class UpdateRequest(BaseModel):
    schema_definition: dict[str, Any]


class ReviseRequest(BaseModel):
    revision_instruction: str = Field(..., min_length=1, max_length=1000)


class ImportOptions(BaseModel):
    bookable: bool = True


@router.post("/generate", response_model=GenerateSchemaResponse)
async def generate_schema(
    request: GenerateSchemaRequest,
    admin: Admin,
) -> GenerateSchemaResponse:
    try:
        gateway = HttpSchemaGeneratorGateway(get_settings(), admin_id=admin.user_id)
        result = await gateway.generate_proposal(request.property_name, created_by=admin.user_id)
    except SchemaGeneratorTimeoutError as exc:
        raise HTTPException(504, "Schema generation timed out. Please try again.") from exc
    except SchemaGeneratorUnavailableError as exc:
        raise HTTPException(status_code=503, detail="Schema generator unavailable") from exc
    return GenerateSchemaResponse(**result)


@router.get("/proposals", response_model=list[SchemaProposal])
async def list_proposals(
    admin: Admin,
    status_filter: str | None = Query(default=None, alias="status"),
) -> list[SchemaProposal]:
    try:
        gateway = HttpSchemaGeneratorGateway(get_settings(), admin_id=admin.user_id)
        rows = await gateway.list_proposals(status=status_filter)
    except SchemaGeneratorUnavailableError as exc:
        raise HTTPException(status_code=503, detail="Schema generator unavailable") from exc
    return [SchemaProposal(**r) for r in rows]


@router.put("/proposals/{proposal_id}", response_model=SchemaProposal)
async def update_proposal(proposal_id: str, request: UpdateRequest, admin: Admin) -> SchemaProposal:
    gateway = HttpSchemaGeneratorGateway(get_settings(), admin_id=admin.user_id)
    try:
        return SchemaProposal(
            **await gateway.update_proposal(proposal_id, request.schema_definition)
        )
    except SchemaGeneratorUnavailableError as exc:
        raise HTTPException(503, "Unable to update schema proposal") from exc


@router.post("/proposals/{proposal_id}/revise", response_model=SchemaProposal)
async def revise_proposal(proposal_id: str, request: ReviseRequest, admin: Admin) -> SchemaProposal:
    gateway = HttpSchemaGeneratorGateway(get_settings(), admin_id=admin.user_id)
    try:
        return SchemaProposal(
            **await gateway.revise_proposal(proposal_id, request.revision_instruction)
        )
    except SchemaGeneratorTimeoutError as exc:
        raise HTTPException(504, "Schema revision timed out. Please try again.") from exc
    except SchemaGeneratorUnavailableError as exc:
        raise HTTPException(503, "Unable to revise schema proposal") from exc


@router.post("/proposals/{proposal_id}/approve", response_model=GenerateSchemaResponse)
async def approve_proposal(proposal_id: str, admin: Admin) -> GenerateSchemaResponse:
    try:
        gateway = HttpSchemaGeneratorGateway(get_settings(), admin_id=admin.user_id)
        result = await gateway.approve_proposal(proposal_id, approved_by=admin.user_id)
    except SchemaGeneratorUnavailableError as exc:
        raise HTTPException(status_code=503, detail="Schema generator unavailable") from exc
    if not result:
        raise HTTPException(status_code=404, detail="Proposal not found or not eligible")
    return GenerateSchemaResponse.model_validate(
        {
            "proposal_id": proposal_id,
            "schema": result["schema_definition"],
            "status": "APPROVED",
        }
    )


@router.post("/proposals/{proposal_id}/reject", response_model=GenerateSchemaResponse)
async def reject_proposal(
    proposal_id: str,
    request: RejectRequest,
    admin: Admin,
) -> GenerateSchemaResponse:
    try:
        gateway = HttpSchemaGeneratorGateway(get_settings(), admin_id=admin.user_id)
        result = await gateway.reject_proposal(
            proposal_id, request.reason, rejected_by=admin.user_id
        )
    except SchemaGeneratorUnavailableError as exc:
        raise HTTPException(status_code=503, detail="Schema generator unavailable") from exc
    if not result:
        raise HTTPException(status_code=404, detail="Proposal not found or not rejectable")
    return GenerateSchemaResponse.model_validate(
        {
            "proposal_id": result["proposal_id"],
            "schema": result["schema_definition"],
            "status": result["status"],
        }
    )


@router.get("/schemas", response_model=list[dict[str, Any]])
async def approved_schemas(admin: Admin) -> list[dict[str, Any]]:
    try:
        rows = await HttpSchemaGeneratorGateway(
            get_settings(), admin_id=admin.user_id
        ).list_approved()
    except SchemaGeneratorUnavailableError as exc:
        raise HTTPException(status_code=503, detail="Schema generator unavailable") from exc
    return [
        {"id": r["schema_id"], "title": r["property_name"], "approvedAt": r["approved_at"]}
        for r in rows
    ]


@router.post("/schemas/{key}/import", response_model=dict[str, Any])
async def import_schema(
    key: str,
    data: ImportOptions,
    db: Database,
    admin: Admin,
) -> dict[str, Any]:
    return {"assetTypeId": await import_schema_as_type(db, key, data.bookable, admin)}


__all__ = ["router"]
