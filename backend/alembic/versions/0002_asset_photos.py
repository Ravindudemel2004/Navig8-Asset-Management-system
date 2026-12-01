"""Add photo_url to assets table.

Revision ID: 0002_asset_photos
Revises: 0001_initial
Create Date: 2026-01-01
"""

from __future__ import annotations

import sqlalchemy as sa

from alembic import op

revision = "0002_asset_photos"
down_revision = "0001_initial"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "assets",
        sa.Column("photo_url", sa.String(length=512), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("assets", "photo_url")
