"""Verify the rooms migration on a disposable PostgreSQL database."""

import os
import subprocess
import sys
from uuid import uuid4

from sqlalchemy import Connection, create_engine, select, text
from sqlalchemy.engine import URL, make_url
from sqlalchemy.exc import IntegrityError

from app.core.config import get_settings
from app.infrastructure.db.asset_search import match_assets
from app.infrastructure.db.models import AssetOrm


def migrate(url: URL, revision: str) -> None:
    env = {**os.environ, "DATABASE_URL": url.render_as_string(hide_password=False)}
    subprocess.run([sys.executable, "-m", "alembic", "upgrade", revision], env=env, check=True)


def rejects(connection: Connection, sql: str) -> None:
    try:
        with connection.begin_nested():
            connection.execute(text(sql))
    except IntegrityError as exc:
        # PostgreSQL uses check_violation for the hierarchy triggers.
        assert getattr(exc.orig, "sqlstate", None) == "23514"
    else:
        raise AssertionError("The database accepted an invalid location or asset assignment")


def verify_upgrade() -> None:
    configured = make_url(get_settings().database_url)
    name = f"navig8_upgrade_{uuid4().hex[:12]}"
    sandbox = configured.set(database=name)
    admin = create_engine(configured, isolation_level="AUTOCOMMIT")
    with admin.connect() as control:
        control.execute(text(f"CREATE DATABASE {name}"))
        engine = create_engine(sandbox)
        try:
            migrate(sandbox, "0003_asset_work_search")
            with engine.begin() as db:
                db.execute(
                    text(
                        "INSERT INTO asset_types (id, code, name, version) VALUES ('type', 'type', 'Type', 1)"
                    )
                )
                db.execute(
                    text(
                        "INSERT INTO assets (id, name, asset_type_id) VALUES ('old', 'Old asset', 'type')"
                    )
                )
                db.execute(
                    text(
                        "INSERT INTO locations (location_id, name, kind) VALUES ('legacy', 'Old place', 'location')"
                    )
                )

            migrate(sandbox, "head")
            with engine.begin() as db:
                assert db.scalar(text("SELECT location_id IS NULL FROM assets WHERE id = 'old'"))
                db.execute(text("UPDATE assets SET name = 'Renamed' WHERE id = 'old'"))
                assert (
                    db.scalar(text("SELECT kind FROM locations WHERE location_id = 'legacy'"))
                    == "location"
                )
                rejects(
                    db,
                    "INSERT INTO assets (id, name, asset_type_id) VALUES ('new', 'New asset', 'type')",
                )
                rejects(
                    db,
                    "INSERT INTO locations (location_id, name, kind) VALUES ('room', 'Room', 'lab')",
                )
                db.execute(
                    text(
                        "INSERT INTO locations (location_id, name, kind) VALUES ('dept', 'Department', 'department')"
                    )
                )
                db.execute(text("""
                    INSERT INTO locations (location_id, name, kind, parent_id)
                    VALUES ('room', 'Room', 'lab', 'dept')
                """))
                rejects(db, "UPDATE assets SET location_id = 'dept' WHERE id = 'old'")
                db.execute(text("UPDATE assets SET location_id = 'room' WHERE id = 'old'"))
                rejects(
                    db,
                    "UPDATE locations SET kind = 'department', parent_id = NULL WHERE location_id = 'room'",
                )
                assert db.scalar(text("SELECT location_id FROM assets WHERE id = 'old'")) == "room"
                db.execute(
                    text("UPDATE assets SET attributes = CAST(:attrs AS jsonb) WHERE id = 'old'"),
                    {"attrs": '{"supported_work":["Calibrate water sensors"]}'},
                )
                for query in ("calibrat water sensors", "calibration water sensor"):
                    matches = match_assets(select(AssetOrm), query, indexed=True)
                    assert len(db.execute(matches).all()) == 1
                db.execute(text("SET LOCAL enable_seqscan = off"))
                sql = matches.compile(bind=db, compile_kwargs={"literal_binds": True})
                assert any(
                    "ix_assets_name_work_search" in line
                    for line in db.execute(text(f"EXPLAIN {sql}")).scalars()
                )
        finally:
            engine.dispose()
            control.execute(text(f"DROP DATABASE {name}"))
    admin.dispose()
    sys.stdout.write(
        "PostgreSQL upgrade preserved legacy assets and verified room rules and indexed task search.\n"
    )


if __name__ == "__main__":
    verify_upgrade()
