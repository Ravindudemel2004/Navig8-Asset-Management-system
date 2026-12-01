from mcp.server.mcpserver import MCPServer
from app.services import SchemaService, AIService
from app.database import init_db
from app.config.settings import settings
import asyncio


mcp = MCPServer("property-schema-generator")


def get_schema_service() -> SchemaService:
    return SchemaService()


def get_ai_service() -> AIService:
    return AIService()


@mcp.tool()
async def generate_property_schema(property_name: str, user_id: str = "mcp_user") -> dict:
    """Generate a property schema proposal for the given property name."""
    await init_db()
    service = get_schema_service()
    result = await service.generate_proposal(property_name=property_name, created_by=user_id)
    return {
        "proposal_id": result["proposal_id"],
        "schema": result["schema"],
        "status": result["status"],
    }


@mcp.tool()
async def get_schema_proposal(proposal_id: str) -> dict:
    """Get a schema proposal by its ID."""
    await init_db()
    service = get_schema_service()
    proposal = await service.get_proposal(proposal_id)
    if not proposal:
        return {"error": "Proposal not found"}
    return proposal


@mcp.tool()
async def revise_property_schema(proposal_id: str, revision_instruction: str, user_id: str = "mcp_user") -> dict:
    """Revise a schema proposal with the given instruction."""
    await init_db()
    service = get_schema_service()
    result = await service.revise_proposal(
        proposal_id=proposal_id,
        revision_instruction=revision_instruction,
        requested_by=user_id,
    )
    if not result:
        return {"error": "Proposal not found or not revisable"}
    return result


@mcp.tool()
async def list_schema_proposals(status: str = None, property_name: str = None, limit: int = 20, offset: int = 0) -> list:
    """List schema proposals with optional filters."""
    await init_db()
    service = get_schema_service()
    proposals = await service.list_proposals(
        status=status,
        property_name=property_name,
        limit=limit,
        offset=offset,
    )
    return proposals


@mcp.tool()
async def get_approved_schema(schema_id: str = None, property_name: str = None) -> dict:
    """Get an approved schema by ID or property name."""
    await init_db()
    service = get_schema_service()
    if schema_id:
        schema = await service.get_approved_schema(schema_id)
    elif property_name:
        schema = await service.get_approved_schema_by_name(property_name)
    else:
        return {"error": "Either schema_id or property_name must be provided"}
    if not schema:
        return {"error": "Schema not found"}
    return schema


@mcp.tool()
async def list_approved_schemas(property_name: str = None, limit: int = 20, offset: int = 0) -> list:
    """List approved schemas."""
    await init_db()
    service = get_schema_service()
    schemas = await service.list_approved_schemas(
        property_name=property_name,
        limit=limit,
        offset=offset,
    )
    return schemas


@mcp.tool()
async def export_schema_json(schema_id: str) -> dict:
    """Export an approved schema as JSON Schema."""
    await init_db()
    service = get_schema_service()
    json_schema = await service.export_schema_json(schema_id)
    if not json_schema:
        return {"error": "Schema not found"}
    return json_schema


@mcp.resource("schema://approved/{schema_id}")
async def approved_schema_resource(schema_id: str) -> str:
    """Resource for an approved schema."""
    await init_db()
    service = get_schema_service()
    schema = await service.get_approved_schema(schema_id)
    if not schema:
        return "Schema not found"
    import json
    return json.dumps(schema["schema_definition"], indent=2)


@mcp.resource("schema://proposals/{status}")
async def proposals_resource(status: str) -> str:
    """Resource for proposals by status."""
    await init_db()
    service = get_schema_service()
    proposals = await service.list_proposals(status=status, limit=50)
    import json
    return json.dumps(proposals, indent=2, default=str)


__all__ = ["mcp"]