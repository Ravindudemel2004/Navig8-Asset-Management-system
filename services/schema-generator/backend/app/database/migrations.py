"""Incremental updates to existing generator data."""

from datetime import UTC, datetime

from motor.motor_asyncio import AsyncIOMotorDatabase

SUPPORTED_WORK_MIGRATION = "supported-work-v1"


async def migrate_database(db: AsyncIOMotorDatabase) -> None:
    # Import lazily because the service package also depends on the database.
    from app.services.validation_service import SUPPORTED_WORK, ensure_supported_work

    if await db.schema_migrations.find_one({"_id": SUPPORTED_WORK_MIGRATION}):
        return

    needs_work = {
        "$or": [
            {"schema_definition.fields": {"$not": {"$elemMatch": {
                "name": SUPPORTED_WORK, "type": "array", "required": True,
            }}}},
            {f"schema_definition.json_schema.properties.{SUPPORTED_WORK}.type": {"$ne": "array"}},
            {"schema_definition.json_schema.required": {"$ne": SUPPORTED_WORK}},
        ],
    }
    for name in ("schema_proposals", "schemas"):
        collection = db[name]
        async for row in collection.find(needs_work, {"schema_definition": 1}):
            previous = row["schema_definition"]
            await collection.update_one(
                {"_id": row["_id"], "schema_definition": {"$eq": previous}},
                {"$set": {"schema_definition": ensure_supported_work(previous)}},
            )
        if await collection.count_documents(needs_work, limit=1):
            raise RuntimeError(f"Supported work migration did not finish for {name}.")

    await db.schema_migrations.update_one(
        {"_id": SUPPORTED_WORK_MIGRATION},
        {"$setOnInsert": {"applied_at": datetime.now(UTC)}},
        upsert=True,
    )
