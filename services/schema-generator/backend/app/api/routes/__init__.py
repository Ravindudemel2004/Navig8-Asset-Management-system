from fastapi import APIRouter, Depends
from app.api.routes.generate import router as generate_router
from app.api.routes.proposals import router as proposals_router
from app.api.routes.approvals import router as approvals_router
from app.api.routes.schemas import router as schemas_router
from app.security import require_main_admin


router = APIRouter(prefix="/api/v1", dependencies=[Depends(require_main_admin)])

router.include_router(generate_router)
router.include_router(proposals_router, prefix="/proposals")
router.include_router(approvals_router, prefix="/approvals")
router.include_router(schemas_router, prefix="/schemas")


__all__ = ["router"]
