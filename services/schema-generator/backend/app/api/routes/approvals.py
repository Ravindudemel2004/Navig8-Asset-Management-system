from fastapi import APIRouter, Depends, HTTPException, status
from app.api.dependencies import get_schema_service
from app.services import SchemaService
from app.schemas import ApproveProposalRequest, ApprovedSchemaResponse
from app.security import require_main_admin


router = APIRouter(prefix="", tags=["Approvals"])


@router.post("/proposals/{proposal_id}/approve", response_model=ApprovedSchemaResponse)
async def approve_proposal(
    proposal_id: str,
    request: ApproveProposalRequest,
    service: SchemaService = Depends(get_schema_service),
    current_user: str = Depends(require_main_admin),
):
    approved_by = current_user
    result = await service.approve_proposal(
        proposal_id=proposal_id,
        approved_by=approved_by,
    )
    if not result:
        raise HTTPException(
            status_code=404,
            detail="Proposal not found or not eligible for approval",
        )

    return result["schema"]


__all__ = ["router"]
