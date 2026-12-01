from typing import Any
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, Field
from sqlalchemy import select

from app.api.v1.storage import Admin, Database, Member, commit
from app.core.security import create_access_token, hash_password, verify_password
from app.infrastructure.db.models import UserOrm

router = APIRouter(tags=["Auth"])


class LoginCredentials(BaseModel):
    # Retain the email field for existing clients while allowing admin usernames.
    email: str = Field(
        max_length=200, pattern=r"^(?:[A-Za-z0-9][A-Za-z0-9_.-]*|[^\s@]+@[^\s@]+\.[^\s@]+)$"
    )
    password: str = Field(min_length=1, max_length=256)


class Credentials(LoginCredentials):
    email: str = Field(max_length=200, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def profile(user: UserOrm) -> dict[str, Any]:
    return {
        "id": user.user_id,
        "name": user.email.split("@")[0],
        "email": user.email,
        "roles": [user.user_type],
    }


async def authenticate(db: Database, email: str, password: str) -> tuple[str, UserOrm]:
    user = await db.scalar(select(UserOrm).where(UserOrm.email == email.strip().lower()))
    if user is None or not verify_password(password, user.password_hash):
        raise HTTPException(401, "Invalid sign-in credentials")
    return create_access_token(user.user_id, roles=[user.user_type]), user


@router.post("/auth/register", status_code=201)
async def register(data: Credentials, db: Database) -> dict[str, Any]:
    if len(data.password) < 8:
        raise HTTPException(422, "Use a password of at least eight characters")
    user = UserOrm(
        user_id=uuid4().hex,
        email=data.email.lower(),
        password_hash=hash_password(data.password),
        user_type="student",
    )
    db.add(user)
    await commit(db)
    return profile(user)


@router.post("/auth/login")
async def login(data: LoginCredentials, db: Database) -> dict[str, Any]:
    token, user = await authenticate(db, data.email, data.password)
    return {"token": token, "user": profile(user)}


@router.post("/auth/token")
async def token(db: Database, form: OAuth2PasswordRequestForm = Depends()) -> dict[str, Any]:
    access, _ = await authenticate(db, form.username, form.password)
    return {"access_token": access, "token_type": "bearer"}


@router.get("/auth/me")
async def me(db: Database, member: Member) -> dict[str, Any]:
    user = await db.get(UserOrm, member.user_id)
    if user is None:
        raise HTTPException(401, "Account unavailable")
    return profile(user)


@router.get("/users")
async def users(db: Database, admin: Admin) -> list[dict[str, Any]]:
    return [profile(user) for user in await db.scalars(select(UserOrm).order_by(UserOrm.email))]
