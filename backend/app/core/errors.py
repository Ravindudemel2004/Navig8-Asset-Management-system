"""Domain errors and FastAPI exception handlers.

Every failure surfaces through a consistent JSON envelope:

    {
      "error": {
        "code": "validation_error",
        "message": "...",
        "details": {"field": ["..."]}
      }
    }

Stack traces are never leaked to the client.
"""

from __future__ import annotations

from typing import Any

from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class AppError(Exception):
    """Base application error with an error code and optional details."""

    def __init__(self, code: str, message: str, details: dict[str, Any] | None = None) -> None:
        self.code = code
        self.message = message
        self.details = details or {}
        super().__init__(message)


class NotFoundError(AppError):
    def __init__(self, resource: str, identifier: str | int) -> None:
        super().__init__(
            code="not_found",
            message=f"{resource} not found",
            details={"resource": resource, "id": str(identifier)},
        )


class ConflictError(AppError):
    def __init__(self, message: str, details: dict[str, Any] | None = None) -> None:
        super().__init__(code="conflict", message=message, details=details or {})


class ValidationError(AppError):
    def __init__(self, message: str, details: dict[str, Any] | None = None) -> None:
        super().__init__(code="validation_error", message=message, details=details or {})


class ForbiddenError(AppError):
    def __init__(self, message: str = "Forbidden") -> None:
        super().__init__(code="forbidden", message=message)


class UnauthorizedError(AppError):
    def __init__(self, message: str = "Unauthorized") -> None:
        super().__init__(code="unauthorized", message=message)


def _error_envelope(code: str, message: str, details: dict[str, Any] | None) -> dict[str, Any]:
    envelope: dict[str, Any] = {"error": {"code": code, "message": message}}
    if details:
        envelope["error"]["details"] = details
    return envelope


async def app_error_handler(request: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, AppError)
    status_map = {
        "not_found": 404,
        "conflict": 409,
        "validation_error": 422,
        "forbidden": 403,
        "unauthorized": 401,
    }
    status_code = status_map.get(exc.code, 400)
    return JSONResponse(
        status_code=status_code, content=_error_envelope(exc.code, exc.message, exc.details)
    )


async def validation_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, RequestValidationError)
    details: dict[str, Any] = {}
    for error in exc.errors():
        field = ".".join(str(part) for part in error.get("loc", [])[1:])
        details.setdefault(field, []).append(error.get("msg", "invalid value"))
    return JSONResponse(
        status_code=422,
        content=_error_envelope("validation_error", "Invalid request payload", details),
    )


async def generic_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Catch-all: never leak stack traces to the client."""
    return JSONResponse(
        status_code=500,
        content=_error_envelope("internal_error", "An unexpected error occurred", {}),
    )


__all__ = [
    "AppError",
    "NotFoundError",
    "ConflictError",
    "ValidationError",
    "ForbiddenError",
    "UnauthorizedError",
    "app_error_handler",
    "validation_exception_handler",
    "generic_exception_handler",
]
