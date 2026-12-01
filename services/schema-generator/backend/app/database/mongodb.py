from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from app.config.settings import settings
from app.database.migrations import migrate_database
from typing import Optional


class Database:
    client: Optional[AsyncIOMotorClient] = None
    db: Optional[AsyncIOMotorDatabase] = None


database = Database()


async def init_db() -> None:
    if database.db is not None:
        return
    database.client = AsyncIOMotorClient(settings.MONGODB_URI)
    database.db = database.client[settings.DB_NAME]
    try:
        await database.client.admin.command("ping")
        await create_indexes()
        await migrate_database(database.db)
    except Exception:
        await close_db()
        raise


async def close_db() -> None:
    if database.client:
        database.client.close()
        database.client = None
        database.db = None


def get_db() -> AsyncIOMotorDatabase:
    if database.db is None:
        raise RuntimeError("Database not initialized. Call init_db() first.")
    return database.db


async def create_indexes() -> None:
    db = get_db()

    # schema_proposals indexes
    await db.schema_proposals.create_index("proposal_id", unique=True)
    await db.schema_proposals.create_index("status")
    await db.schema_proposals.create_index("property_name")
    await db.schema_proposals.create_index("created_at")
    await db.schema_proposals.create_index("created_by")

    # schemas indexes
    await db.schemas.create_index([("schema_id", 1), ("version", 1)], unique=True)
    await db.schemas.create_index("property_name")
    await db.schemas.create_index("approved_at")

    # audit_logs indexes
    await db.audit_logs.create_index("timestamp")
    await db.audit_logs.create_index("action")
    await db.audit_logs.create_index("target_id")
    await db.audit_logs.create_index("user_id")

    # For future actual property records
    await db.properties.create_index("property_id", unique=True)
