from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime


class GenerateSchemaRequest(BaseModel):
    property_name: str = Field(..., min_length=1, max_length=200)
    api_key: Optional[str] = Field(default=None)
    model: Optional[str] = Field(default=None)
    created_by: Optional[str] = Field(default=None)


class GenerateSchemaResponse(BaseModel):
    proposal_id: str
    schema: Dict[str, Any]
    status: str


class SchemaProposalResponse(BaseModel):
    proposal_id: str
    property_name: str
    schema_definition: Dict[str, Any]
    status: str
    ai_provider: str
    ai_model: str
    prompt_version: str
    created_by: str
    created_at: datetime
    updated_at: datetime
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    revision_number: int
    rejection_reason: Optional[str] = None


class UpdateSchemaProposalRequest(BaseModel):
    schema_definition: Dict[str, Any]


class ReviseSchemaRequest(BaseModel):
    revision_instruction: str = Field(..., min_length=1, max_length=1000)
    api_key: Optional[str] = Field(default=None)
    model: Optional[str] = Field(default=None)


class RejectProposalRequest(BaseModel):
    reason: str = Field(..., min_length=1, max_length=500)
    rejected_by: Optional[str] = Field(default=None)


class ApproveProposalRequest(BaseModel):
    approved_by: Optional[str] = Field(default=None)


class ApprovedSchemaResponse(BaseModel):
    schema_id: str
    property_name: str
    schema_definition: Dict[str, Any]
    version: int
    approved_by: str
    approved_at: datetime
    created_at: datetime
    updated_at: datetime


class ListProposalsQuery(BaseModel):
    status: Optional[str] = None
    property_name: Optional[str] = None
    limit: int = Field(default=20, ge=1, le=100)
    offset: int = Field(default=0, ge=0)


class ListSchemasQuery(BaseModel):
    property_name: Optional[str] = None
    limit: int = Field(default=20, ge=1, le=100)
    offset: int = Field(default=0, ge=0)


class DashboardStatsResponse(BaseModel):
    total_proposals: int
    pending_approvals: int
    approved_schemas: int
    rejected_proposals: int


__all__ = [
    "GenerateSchemaRequest",
    "GenerateSchemaResponse",
    "SchemaProposalResponse",
    "UpdateSchemaProposalRequest",
    "ReviseSchemaRequest",
    "RejectProposalRequest",
    "ApproveProposalRequest",
    "ApprovedSchemaResponse",
    "ListProposalsQuery",
    "ListSchemasQuery",
    "DashboardStatsResponse",
]