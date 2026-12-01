"""Index literal prefixes alongside stemmed asset and task words."""

from alembic import op

revision = "0005_asset_work_prefixes"
down_revision = "0004_department_rooms"
branch_labels = None
depends_on = None

DOCUMENT = "name || ' ' || coalesce(attributes ->> 'supported_work', '')"


def replace_search_index(expression: str) -> None:
    op.execute(f"CREATE INDEX ix_assets_search_replacement ON assets USING gin (({expression}))")
    op.drop_index("ix_assets_name_work_search", table_name="assets")
    op.execute("ALTER INDEX ix_assets_search_replacement RENAME TO ix_assets_name_work_search")


def upgrade() -> None:
    replace_search_index(
        f"to_tsvector('english'::regconfig, {DOCUMENT}) || to_tsvector('simple'::regconfig, {DOCUMENT})"
    )


def downgrade() -> None:
    replace_search_index(f"to_tsvector('english'::regconfig, {DOCUMENT})")
