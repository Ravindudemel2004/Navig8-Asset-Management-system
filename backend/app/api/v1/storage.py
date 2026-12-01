from typing import Annotated, TypeVar

from fastapi import Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import CurrentUser, get_session_dependency, require_authenticated, require_role
from app.infrastructure.db.models import Base

Database = Annotated[AsyncSession, Depends(get_session_dependency)]
Member = Annotated[CurrentUser, Depends(require_authenticated)]
Admin = Annotated[CurrentUser, Depends(require_role("admin"))]
T = TypeVar("T", bound=Base)


async def required(db: AsyncSession, model: type[T], key: str, lock: bool = False) -> T:
    row = await db.get(model, key, with_for_update=lock or None)
    if row is None:
        raise HTTPException(404, f"{model.__tablename__} entry not found")
    return row


async def commit(db: AsyncSession) -> None:
    try:
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            409, "The record conflicts with an existing or referenced entry"
        ) from exc
