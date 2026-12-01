from fastapi import APIRouter, Depends, Query, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from app.api.dependencies import get_schema_service
from app.services import SchemaService
from app.schemas import (
    GenerateSchemaRequest,
    GenerateSchemaResponse,
    DashboardStatsResponse,
)
from app.config.settings import settings
from app.security import require_main_admin
import logging

logger = logging.getLogger(__name__)


router = APIRouter(prefix="/generate", tags=["Schema Generation"])


@router.post("", response_model=GenerateSchemaResponse)
async def generate_schema(
    request: GenerateSchemaRequest,
    service: SchemaService = Depends(get_schema_service),
    current_user: str = Depends(require_main_admin),
):
    created_by = current_user
    logger.info(f"Generating schema for property: {request.property_name}, user: {created_by}")
    try:
        result = await service.generate_proposal(
            property_name=request.property_name,
            created_by=created_by,
            api_key=request.api_key,
            model=request.model,
        )
        logger.info(f"Schema generated successfully: {result['proposal_id']}")
        return result
    except TimeoutError as exc:
        raise HTTPException(status_code=504, detail="The AI provider timed out") from exc
    except RuntimeError as exc:
        logger.error(f"AI provider failure: {exc}")
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc
    except ValueError as exc:
        logger.error(f"Generated schema was invalid: {exc}")
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Unexpected schema generation failure")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Schema generation failed") from exc


@router.get("/debug/routes")
async def debug_routes(current_user: str = Depends(require_main_admin)):
    import inspect
    routes_info = []
    for route in router.routes:
        if hasattr(route, 'path') and hasattr(route, 'endpoint'):
            try:
                sig = str(inspect.signature(route.endpoint))
                routes_info.append({"path": route.path, "signature": sig})
            except Exception as e:
                routes_info.append({"path": route.path, "error": str(e)})
    return {"routes": routes_info}


__all__ = ["router"]
