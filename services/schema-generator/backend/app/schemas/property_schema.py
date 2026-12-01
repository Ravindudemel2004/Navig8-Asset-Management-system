from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List


class PropertySchemaFieldRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    type: str = Field(..., pattern="^(string|integer|number|boolean|date|array|object)$")
    description: str = ""
    required: bool = False
    constraints: Dict[str, Any] = Field(default_factory=dict)
    unit: Optional[str] = None
    example: Optional[str] = None


class PropertySchemaRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: str = ""
    fields: List[PropertySchemaFieldRequest]


class PropertySchemaResponse(BaseModel):
    id: str
    name: str
    description: str
    fields: List[PropertySchemaFieldRequest]
    version: int
    created_at: str
    updated_at: str


__all__ = [
    "PropertySchemaFieldRequest",
    "PropertySchemaRequest",
    "PropertySchemaResponse",
]