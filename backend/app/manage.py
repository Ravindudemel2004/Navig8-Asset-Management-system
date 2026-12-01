"""Create a platform administrator using an interactive password prompt."""

import argparse
import asyncio
from getpass import getpass
from uuid import uuid4

from sqlalchemy import select

from app.api.v1.auth import LoginCredentials
from app.core.security import hash_password
from app.infrastructure.db.models import UserOrm
from app.infrastructure.db.session import get_session


async def create_admin(email: str, password: str) -> None:
    credentials = LoginCredentials(email=email, password=password)
    if len(password) < 8:
        raise SystemExit("Use a password of at least eight characters")
    async for db in get_session():
        email = credentials.email.lower()
        if await db.scalar(select(UserOrm).where(UserOrm.email == email)):
            raise SystemExit("Email already registered")
        db.add(
            UserOrm(
                user_id=uuid4().hex,
                email=email,
                user_type="admin",
                password_hash=hash_password(password),
            )
        )
        await db.commit()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("email", metavar="USERNAME_OR_EMAIL")
    asyncio.run(create_admin(parser.parse_args().email, getpass()))
