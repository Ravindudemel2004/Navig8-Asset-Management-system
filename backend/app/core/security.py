"""Security primitives: JWT signing/verification and password hashing.

Used from Phase 2 onward; exposed as Phase 1 infrastructure primitives.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

import jwt
from passlib.context import CryptContext  # type: ignore[import-untyped]

from app.core.config import Settings, get_settings

# Argon2 where available; bcrypt falls back otherwise.
pwd_context = CryptContext(schemes=["argon2", "bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    """Hash a plain-text password."""

    return str(pwd_context.hash(password))


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain-text password against its hash."""

    return bool(pwd_context.verify(plain_password, hashed_password))


def create_access_token(
    subject: str,
    *,
    roles: list[str] | None = None,
    settings: Settings | None = None,
    expires_delta: timedelta | None = None,
) -> str:
    """Create a signed JWT access token."""

    settings = settings or get_settings()
    now = datetime.now(UTC)
    expires = now + (expires_delta or timedelta(minutes=settings.jwt_access_token_expire_minutes))

    payload: dict[str, object] = {
        "sub": subject,
        "exp": expires,
        "iat": now,
        "iss": settings.app_name,
        "roles": roles or [],
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str, settings: Settings | None = None) -> dict[str, object]:
    """Decode and validate a JWT access token.

    Raises `jwt.PyJWTError` on invalid/expired tokens.
    """

    settings = settings or get_settings()
    return jwt.decode(
        token,
        settings.jwt_secret_key,
        algorithms=[settings.jwt_algorithm],
        issuer=settings.app_name,
    )


def extract_bearer_token(authorization: str | None) -> str | None:
    """Extract the bearer token from an Authorization header."""

    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    return authorization.split(" ", 1)[1]


__all__ = [
    "hash_password",
    "verify_password",
    "create_access_token",
    "decode_access_token",
    "extract_bearer_token",
]
