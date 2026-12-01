"""Dependency injection: current user, role enforcement, repositories, gateways.

Wiring rule (one-way dependency): api -> services -> domain <- infrastructure.
All concrete implementations are registered here so api and service layers never
import infrastructure directly.
"""

from __future__ import annotations

from collections.abc import AsyncGenerator, Callable, Coroutine
from typing import Any, cast

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jwt import PyJWTError as JWTError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.security import decode_access_token
from app.domain.interfaces.asset_repository import AssetRepository
from app.domain.interfaces.asset_type_repository import AssetTypeRepository
from app.domain.interfaces.booking_repository import BookingRepository
from app.domain.interfaces.user_repository import UserRepository
from app.infrastructure.db.session import get_session

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/token", auto_error=False)


class CurrentUser:
    """Minimal authenticated user context passed through use-case boundaries."""

    def __init__(self, user_id: str, email: str, roles: list[str]) -> None:
        self.user_id = user_id
        self.email = email
        self.roles = list(roles)

    def has_role(self, role: str) -> bool:
        return role in self.roles


async def get_session_dependency() -> AsyncGenerator[AsyncSession, None]:
    """Yield a SQLAlchemy async session."""

    async for session in get_session():
        yield session


async def get_current_user(
    token: str | None = Depends(oauth2_scheme), settings: Settings = Depends(get_settings)
) -> CurrentUser | None:
    """Decode the bearer token, if present, into a CurrentUser.

    Returns None when no token was provided (endpoints can then allow anonymous).
    """

    if token is None:
        return None
    try:
        payload = decode_access_token(token, settings=settings)
    except JWTError:
        return None
    user_id = str(payload.get("sub", ""))
    email = str(payload.get("email", ""))
    roles = list(cast(list[str], payload.get("roles") or []))
    if not user_id:
        return None
    return CurrentUser(user_id=user_id, email=email, roles=roles)


def require_authenticated(
    current_user: CurrentUser | None = Depends(get_current_user),
) -> CurrentUser:
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required"
        )
    return current_user


def require_role(*roles: str) -> Callable[[CurrentUser], Coroutine[Any, Any, CurrentUser]]:
    """Return a dependency that requires at least one of the given roles."""

    async def checker(
        current_user: CurrentUser = Depends(require_authenticated),
    ) -> CurrentUser:
        if not any(current_user.has_role(role) for role in roles):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f'Requires one of roles: {", ".join(roles)}',
            )
        return current_user

    return checker


# ---------------------------------------------------------------------------
# Repository / gateway wiring (implemented concretely in infrastructure)
# ---------------------------------------------------------------------------


def get_asset_repository(
    session: AsyncSession = Depends(get_session_dependency),
) -> AssetRepository:
    from app.infrastructure.db.repositories.sql_asset_repository import SqlAssetRepository

    return SqlAssetRepository(session)


def get_asset_type_repository(
    session: AsyncSession = Depends(get_session_dependency),
) -> AssetTypeRepository:
    from app.infrastructure.db.repositories.sql_asset_type_repository import SqlAssetTypeRepository

    return SqlAssetTypeRepository(session)


def get_booking_repository(
    session: AsyncSession = Depends(get_session_dependency),
) -> BookingRepository:
    from app.infrastructure.db.repositories.sql_booking_repository import SqlBookingRepository

    return SqlBookingRepository(session)


def get_user_repository(session: AsyncSession = Depends(get_session_dependency)) -> UserRepository:
    from app.infrastructure.db.repositories.sql_user_repository import SqlUserRepository

    return SqlUserRepository(session)


__all__ = [
    "CurrentUser",
    "get_session_dependency",
    "get_current_user",
    "require_authenticated",
    "require_role",
    "get_asset_repository",
    "get_asset_type_repository",
    "get_booking_repository",
    "get_user_repository",
]
