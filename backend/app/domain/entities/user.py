"""Domain entity: User."""

from __future__ import annotations


class User:
    """A user of the platform with a role profile."""

    def __init__(
        self,
        user_id: str,
        email: str,
        user_type: str = "student",
        roles: list[str] | None = None,
        password_hash: str | None = None,
    ) -> None:
        self.user_id = user_id
        self.email = email
        self.password_hash = password_hash
        self.user_type = user_type
        self.roles = list(roles) if roles is not None else [user_type]


__all__ = ["User"]
