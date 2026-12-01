"""Index full-text asset name and supported work searches."""

from alembic import op

revision = "0003_asset_work_search"
down_revision = "0002_asset_photos"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE INDEX ix_assets_name_work_search ON assets USING gin
        (to_tsvector('english'::regconfig,
            name || ' ' || coalesce(attributes ->> 'supported_work', '')))
        """)


def downgrade() -> None:
    op.drop_index("ix_assets_name_work_search", table_name="assets")
