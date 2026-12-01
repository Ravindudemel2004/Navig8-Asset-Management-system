from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

from app.config.settings import settings

bearer = HTTPBearer(auto_error=False)


def verify_admin_token(token: str | None) -> str:
    if len(settings.GENERATOR_SECRET_KEY.encode()) < 32:
        raise HTTPException(503, "Generator signing key is not configured")

    try:
        if not token:
            raise JWTError("Missing token")
        claims = jwt.decode(
            token,
            settings.GENERATOR_SECRET_KEY,
            algorithms=["HS256"],
            issuer="navig8-backend",
            audience="schema-generator",
            options={"require_exp": True, "require_sub": True, "require_iss": True, "require_aud": True},
        )
        if not claims["sub"]:
            raise JWTError("Missing admin ID")
        return claims["sub"]
    except JWTError as exc:
        raise HTTPException(
            401, "Invalid generator service token", headers={"WWW-Authenticate": "Bearer"}
        ) from exc


def require_main_admin(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> str:
    return verify_admin_token(credentials.credentials if credentials else None)
