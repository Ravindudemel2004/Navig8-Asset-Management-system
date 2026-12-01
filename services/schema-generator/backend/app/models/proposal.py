from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, Dict, Any, List
from enum import Enum
from bson import ObjectId


class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid ObjectId")
        return ObjectId(v)

    @classmethod
    def __get_pydantic_json_schema__(cls, core_schema, handler):
        return {"type": "string"}


class ProposalStatus(str, Enum):
    PENDING_APPROVAL = "pending_approval"
    APPROVED = "approved"
    REJECTED = "rejected"


class SchemaProposal(BaseModel):
    id: Optional[PyObjectId] = Field(default=None, alias="_id")
    proposal_id: str
    property_name: str
    schema_definition: Dict[str, Any]
    status: ProposalStatus = ProposalStatus.PENDING_APPROVAL
    ai_provider: str
    ai_model: str
    prompt_version: str = "1.0"
    created_by: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    revision_number: int = 1
    rejection_reason: Optional[str] = None

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}


class ApprovedSchema(BaseModel):
    id: Optional[PyObjectId] = Field(default=None, alias="_id")
    schema_id: str
    property_name: str
    schema_definition: Dict[str, Any]
    version: int = 1
    approved_by: str
    approved_at: datetime = Field(default_factory=datetime.utcnow)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}


class AuditAction(str, Enum):
    SCHEMA_GENERATION = "schema_generation"
    SCHEMA_MODIFICATION = "schema_modification"
    AI_REVISION_REQUEST = "ai_revision_request"
    PROPOSAL_REJECTION = "proposal_rejection"
    SCHEMA_APPROVAL = "schema_approval"
    SCHEMA_PUBLICATION = "schema_publication"
    SCHEMA_DOWNLOAD = "schema_download"


class AuditLog(BaseModel):
    id: Optional[PyObjectId] = Field(default=None, alias="_id")
    user_id: str
    action: AuditAction
    target_id: str
    target_type: str
    details: Dict[str, Any] = Field(default_factory=dict)
    timestamp: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}


class PropertySchemaField(BaseModel):
    name: str
    type: str
    description: str = ""
    required: bool = False
    constraints: Dict[str, Any] = Field(default_factory=dict)
    unit: Optional[str] = None
    example: Optional[str] = None


class PropertySchema(BaseModel):
    id: str
    name: str
    description: str = ""
    fields: List[PropertySchemaField]
    version: int = 1
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        json_encoders = {datetime: lambda v: v.isoformat()}


__all__ = [
    "ProposalStatus",
    "SchemaProposal",
    "ApprovedSchema",
    "AuditAction",
    "AuditLog",
    "PropertySchemaField",
    "PropertySchema",
    "PyObjectId",
]