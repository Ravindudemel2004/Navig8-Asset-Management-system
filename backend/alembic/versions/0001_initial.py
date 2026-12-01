"""Initial schema migration (base tables).

Navig8 EFac Phase 1 scaffold metadata tables:
- users, asset_types, attribute_definitions, service_offerings
- locations, tags, asset_tags
- assets (JSONB attributes), bookings
- schema_import_logs
"""

from __future__ import annotations

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("user_id", sa.String(64), primary_key=True),
        sa.Column("email", sa.String(200), nullable=False, unique=True, index=True),
        sa.Column("user_type", sa.String(50), default="student"),
        sa.Column("password_hash", sa.String(300), nullable=False),
    )

    op.create_table(
        "asset_types",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("code", sa.String(100), nullable=False, unique=True, index=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("version", sa.Integer(), default=1, nullable=False),
        sa.Column("status", sa.String(50), default="active"),
        sa.Column("bookable", sa.Boolean(), default=False),
        sa.Column("source_schema_id", sa.String(100), nullable=True),
        sa.Column("source_schema_version", sa.String(50), nullable=True),
        sa.Column("json_schema_snapshot", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("created_by", sa.String(200), nullable=True),
    )

    op.create_table(
        "attribute_definitions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "asset_type_id",
            sa.String(64),
            sa.ForeignKey("asset_types.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("key", sa.String(100), nullable=False),
        sa.Column("label", sa.String(200), nullable=False),
        sa.Column("data_type", sa.String(50), nullable=False),
        sa.Column("required", sa.Boolean(), default=False),
        sa.Column("searchable", sa.Boolean(), default=False),
        sa.Column("unit", sa.String(100), nullable=True),
        sa.Column("enum_values", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("help_text", sa.Text(), nullable=True),
    )
    op.create_index(
        "ix_attribute_definitions_type_key",
        "attribute_definitions",
        ["asset_type_id", "key"],
        unique=True,
    )

    op.create_table(
        "service_offerings",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "asset_type_id",
            sa.String(64),
            sa.ForeignKey("asset_types.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
    )

    op.create_table(
        "locations",
        sa.Column("location_id", sa.String(64), primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("kind", sa.String(100), nullable=False),
        sa.Column(
            "parent_id",
            sa.String(64),
            sa.ForeignKey("locations.location_id"),
            nullable=True,
            index=True,
        ),
    )

    op.create_table(
        "tags",
        sa.Column("tag_id", sa.String(64), primary_key=True),
        sa.Column("label", sa.String(100), nullable=False, unique=True),
    )

    op.create_table(
        "assets",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("status", sa.String(50), default="active"),
        sa.Column(
            "asset_type_id",
            sa.String(64),
            sa.ForeignKey("asset_types.id"),
            nullable=False,
            index=True,
        ),
        sa.Column(
            "location_id",
            sa.String(64),
            sa.ForeignKey("locations.location_id"),
            nullable=True,
            index=True,
        ),
        sa.Column("attributes", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("created_by", sa.String(200), nullable=True),
    )
    op.create_index(
        "ix_assets_attributes_gin",
        "assets",
        ["attributes"],
        postgresql_using="gin",
        postgresql_ops={"attributes": "jsonb_ops"},
    )

    op.create_table(
        "asset_tags",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "asset_id",
            sa.String(64),
            sa.ForeignKey("assets.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column(
            "tag_id",
            sa.String(64),
            sa.ForeignKey("tags.tag_id", ondelete="CASCADE"),
            nullable=False,
        ),
    )

    op.create_table(
        "bookings",
        sa.Column("booking_id", sa.String(64), primary_key=True),
        sa.Column(
            "asset_id", sa.String(64), sa.ForeignKey("assets.id"), nullable=False, index=True
        ),
        sa.Column("user_id", sa.String(64), nullable=False, index=True),
        sa.Column("start_at", sa.DateTime(timezone=True), nullable=False, index=True),
        sa.Column("end_at", sa.DateTime(timezone=True), nullable=False, index=True),
        sa.Column("purpose", sa.Text(), nullable=False),
        sa.Column("status", sa.String(20), default="PENDING"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_bookings_asset_slot", "bookings", ["asset_id", "start_at", "end_at"])

    op.create_table(
        "schema_import_logs",
        sa.Column("log_id", sa.String(64), primary_key=True),
        sa.Column("source_schema_id", sa.String(100), nullable=False, index=True),
        sa.Column("imported_by", sa.String(200), nullable=True),
        sa.Column("imported_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("mapping_notes", sa.Text(), nullable=True),
    )


def downgrade() -> None:
    op.drop_table("schema_import_logs")
    op.drop_index("ix_bookings_asset_slot")
    op.drop_table("bookings")
    op.drop_index("ix_assets_attributes_gin")
    op.drop_table("asset_tags")
    op.drop_table("assets")
    op.drop_table("tags")
    op.drop_table("locations")
    op.drop_table("service_offerings")
    op.drop_table("attribute_definitions")
    op.drop_table("asset_types")
    op.drop_table("users")


__all__ = ["upgrade", "downgrade"]
