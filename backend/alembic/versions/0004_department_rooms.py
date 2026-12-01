"""Enforce department and room relationships for new catalogue writes."""

from alembic import op

revision = "0004_department_rooms"
down_revision = "0003_asset_work_search"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE FUNCTION validate_catalogue_location() RETURNS trigger
        LANGUAGE plpgsql AS $$
        DECLARE
            department_kind text;
        BEGIN
            IF TG_OP = 'UPDATE' THEN
                IF NEW.kind IS NOT DISTINCT FROM OLD.kind
                   AND NEW.parent_id IS NOT DISTINCT FROM OLD.parent_id THEN
                    RETURN NEW;
                END IF;
            END IF;

            IF NEW.kind = 'department' THEN
                IF NEW.parent_id IS NOT NULL OR EXISTS (
                    SELECT 1 FROM assets WHERE location_id = NEW.location_id
                ) THEN
                    RAISE EXCEPTION 'A department cannot have a parent or directly contain assets'
                        USING ERRCODE = '23514';
                END IF;
            ELSIF NEW.kind IN ('lab', 'lecture_room', 'study_room') THEN
                SELECT kind INTO department_kind
                FROM locations WHERE location_id = NEW.parent_id FOR SHARE;
                IF NEW.parent_id = NEW.location_id OR department_kind IS DISTINCT FROM 'department'
                   OR EXISTS (SELECT 1 FROM locations WHERE parent_id = NEW.location_id) THEN
                    RAISE EXCEPTION 'A room must belong to a department and cannot contain rooms'
                        USING ERRCODE = '23514';
                END IF;
            ELSE
                RAISE EXCEPTION 'Invalid department or room type' USING ERRCODE = '23514';
            END IF;
            RETURN NEW;
        END;
        $$
        """)
    op.execute("""
        CREATE TRIGGER catalogue_location_hierarchy
        BEFORE INSERT OR UPDATE OF kind, parent_id ON locations
        FOR EACH ROW EXECUTE FUNCTION validate_catalogue_location()
        """)
    op.execute("""
        CREATE FUNCTION validate_asset_room() RETURNS trigger
        LANGUAGE plpgsql AS $$
        DECLARE
            room_kind text;
            department_id text;
            department_kind text;
        BEGIN
            IF TG_OP = 'UPDATE' THEN
                IF NEW.location_id IS NOT DISTINCT FROM OLD.location_id THEN
                    RETURN NEW;
                END IF;
            END IF;

            SELECT kind, parent_id INTO room_kind, department_id
            FROM locations WHERE location_id = NEW.location_id FOR SHARE;
            SELECT kind INTO department_kind
            FROM locations WHERE location_id = department_id FOR SHARE;
            IF room_kind IS NULL OR room_kind NOT IN ('lab', 'lecture_room', 'study_room')
               OR department_kind IS DISTINCT FROM 'department' THEN
                RAISE EXCEPTION 'An asset must be assigned to a room in a department'
                    USING ERRCODE = '23514';
            END IF;
            RETURN NEW;
        END;
        $$
        """)
    op.execute("""
        CREATE TRIGGER catalogue_asset_requires_room
        BEFORE INSERT OR UPDATE OF location_id ON assets
        FOR EACH ROW EXECUTE FUNCTION validate_asset_room()
        """)


def downgrade() -> None:
    op.execute("DROP TRIGGER catalogue_asset_requires_room ON assets")
    op.execute("DROP FUNCTION validate_asset_room()")
    op.execute("DROP TRIGGER catalogue_location_hierarchy ON locations")
    op.execute("DROP FUNCTION validate_catalogue_location()")
