"""Asset type registry: validate and register asset types."""

from __future__ import annotations

from app.domain.entities.asset_type import AssetType, AssetTypeDraft
from app.domain.entities.attribute_definition import AttributeDefinition
from app.domain.interfaces.asset_type_repository import AssetTypeRepository
from app.domain.rules.attribute_validator import AttributeValidator


class AssetTypeRegistry:
    """Central registry: validates assets against their AssetType definition."""

    def __init__(self, repository: AssetTypeRepository) -> None:
        self._repository = repository
        self._cache: dict[str, AssetType] = {}

    async def register(self, draft: AssetTypeDraft) -> AssetType:
        """Persist a new asset type (new code or new version)."""

        existing = await self._repository.get_by_code(draft.code)
        version = (existing.version + 1) if existing else 1

        asset_type = AssetType(
            id=existing.id if existing else f"at_{draft.code}_v{version}",
            code=draft.code,
            name=draft.name,
            version=version,
            status="active",
            bookable=draft.bookable,
            source_schema_id=draft.source_schema_id,
            source_schema_version=str(draft.source_schema_version),
            json_schema_snapshot=draft.json_schema_snapshot,
        )
        if existing:
            asset_type.created_at = existing.created_at
            asset_type.created_by = existing.created_by
            saved = await self._repository.update(asset_type)
        else:
            saved = await self._repository.add(asset_type)
        self._cache[saved.id] = saved
        return saved

    async def get(self, asset_type_id: str) -> AssetType | None:
        if asset_type_id in self._cache:
            return self._cache[asset_type_id]
        at = await self._repository.get(asset_type_id)
        if at:
            self._cache[asset_type_id] = at
        return at

    def build_validator(self, asset_type: AssetType) -> AttributeValidator:
        """Build a validator from the asset type's JSON schema snapshot."""

        definitions: dict[str, AttributeDefinition] = {}
        schema = asset_type.json_schema_snapshot or {}
        properties = schema.get("properties", {})
        required = set(schema.get("required", []))

        for key, prop in properties.items():
            data_type = prop.get("type", "string")
            definitions[key] = AttributeDefinition(
                key=key,
                label=prop.get("description") or key,
                data_type=data_type,
                required=key in required,
                searchable=False,
                unit=prop.get("unit"),
                enum_values=prop.get("enum"),
                help_text=prop.get("description"),
            )
        return AttributeValidator(definitions)


__all__ = ["AssetTypeRegistry"]
