from fastapi import APIRouter, Depends, Query, HTTPException, status
from typing import Optional
from app.api.dependencies import get_schema_service
from app.services import SchemaService
from app.schemas import (
    SchemaProposalResponse,
    UpdateSchemaProposalRequest,
    ReviseSchemaRequest,
    RejectProposalRequest,
    ListProposalsQuery,
)
from app.security import require_main_admin
from app.models import ProposalStatus


router = APIRouter(prefix="", tags=["Proposals"])


@router.get("", response_model=list[SchemaProposalResponse])
async def list_proposals(
    status: Optional[str] = Query(None),
    property_name: Optional[str] = Query(None),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    service: SchemaService = Depends(get_schema_service),
    current_user: str = Depends(require_main_admin),
):
    proposals = await service.list_proposals(
        status=status,
        property_name=property_name,
        limit=limit,
        offset=offset,
    )
    return proposals


@router.get("/{proposal_id}", response_model=SchemaProposalResponse)
async def get_proposal(
    proposal_id: str,
    service: SchemaService = Depends(get_schema_service),
    current_user: str = Depends(require_main_admin),
):
    proposal = await service.get_proposal(proposal_id)
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    return proposal


@router.put("/{proposal_id}", response_model=SchemaProposalResponse)
async def update_proposal(
    proposal_id: str,
    request: UpdateSchemaProposalRequest,
    service: SchemaService = Depends(get_schema_service),
    current_user: str = Depends(require_main_admin),
):
    proposal = await service.update_proposal(
        proposal_id=proposal_id,
        schema_definition=request.schema_definition,
        updated_by=current_user,
    )
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    return proposal


@router.post("/{proposal_id}/revise", response_model=SchemaProposalResponse)
async def revise_proposal(
    proposal_id: str,
    request: ReviseSchemaRequest,
    service: SchemaService = Depends(get_schema_service),
    current_user: str = Depends(require_main_admin),
):
    try:
        proposal = await service.revise_proposal(
            proposal_id=proposal_id,
            revision_instruction=request.revision_instruction,
            requested_by=current_user,
            api_key=request.api_key,
            model=request.model,
        )
    except TimeoutError as exc:
        raise HTTPException(status_code=504, detail="The AI provider timed out") from exc
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found or not revisable")
    return proposal


@router.post("/{proposal_id}/reject", response_model=SchemaProposalResponse)
async def reject_proposal(
    proposal_id: str,
    request: RejectProposalRequest,
    service: SchemaService = Depends(get_schema_service),
    current_user: str = Depends(require_main_admin),
):
    rejected_by = current_user
    proposal = await service.reject_proposal(
        proposal_id=proposal_id,
        reason=request.reason,
        rejected_by=rejected_by,
    )
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found or not rejectable")
    return proposal


__all__ = ["router"]
