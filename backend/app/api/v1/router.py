from fastapi import APIRouter

from app.api.v1 import auth, bookings, catalogue, external, health, imports, schema_generation

router = APIRouter(prefix="/api/v1")
router.add_api_route("/health", health.health, methods=["GET"], tags=["Health"])
for module in (auth, catalogue, bookings, imports, schema_generation, external):
    router.include_router(module.router)
