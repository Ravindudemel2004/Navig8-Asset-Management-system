"""SQLAlchemy async engine and session factory."""

from __future__ import annotations

from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.config import Settings, get_settings

_async_engine: AsyncEngine | None = None
_async_session_factory: async_sessionmaker[AsyncSession] | None = None


def _init(settings: Settings | None = None) -> None:
    global _async_engine, _async_session_factory
    if _async_engine is not None:
        return
    settings = settings or get_settings()
    _async_engine = create_async_engine(
        url=settings.database_url,
        echo=settings.db_echo,
        pool_size=settings.db_pool_size,
        max_overflow=settings.db_max_overflow,
        pool_pre_ping=True,
    )
    _async_session_factory = async_sessionmaker(
        bind=_async_engine,
        class_=AsyncSession,
        expire_on_commit=False,
        autoflush=False,
        autocommit=False,
    )


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    """Yield an async database session."""

    if _async_session_factory is None:
        _init()
    assert _async_session_factory is not None
    async with _async_session_factory() as session:
        try:
            yield session
        finally:
            await session.close()


def init_settings() -> Settings:
    """Return the current Settings instance for bootstrap purposes."""

    return get_settings()


__all__ = ["get_session", "init_settings"]
