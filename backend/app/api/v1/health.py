"""Health endpoint and root."""

from __future__ import annotations

from fastapi import APIRouter

router = APIRouter()


@router.get(
    "/health", summary="Health check", description="Returns the status of the main backend service."
)
async def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/", summary="API root")
async def root() -> dict[str, str]:
    return {"service": "Navig8 EFac API", "version": "1.0.0"}


__all__ = ["router"]
