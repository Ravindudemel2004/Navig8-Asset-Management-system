"""User repository port."""

from __future__ import annotations

from abc import ABC, abstractmethod

from app.domain.entities.user import User


class UserRepository(ABC):
    """Port for user persistence."""

    @abstractmethod
    async def add(self, user: User) -> User:
        """Persist a new user."""
        ...

    @abstractmethod
    async def get(self, user_id: str) -> User | None:
        """Fetch a user by id."""
        ...

    @abstractmethod
    async def get_by_email(self, email: str) -> User | None:
        """Fetch a user by email."""
        ...

    @abstractmethod
    async def update(self, user: User) -> User:
        """Update a user."""
        ...


__all__ = ["UserRepository"]
