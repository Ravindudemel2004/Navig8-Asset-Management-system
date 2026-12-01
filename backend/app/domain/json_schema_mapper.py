"""Map a standard JSON Schema to an AssetTypeDraft (Phase 4)."""

from __future__ import annotations

from typing import Any

from app.domain.asset_work import SUPPORTED_WORK
from app.domain.entities.asset_type import AssetTypeDraft


class JsonSchemaMapper:
    """Translate JSON Schema (draft-07/2019-09/2020-12) into AssetTypeDraft.

    Unsupported constructs (oneOf, anyOf, $ref, conditional, etc.) emit warnings
    but do not crash — they are skipped with a note in the returned draft.
    """

    SUPPORTED_TYPES = {"string", "integer", "number", "boolean", "date", "array", "object"}

    def __init__(self) -> None:
        self.warnings: list[str] = []

    def to_draft(self, json_schema: dict[str, Any], source_schema_id: str) -> AssetTypeDraft:
        self.warnings.clear()
        properties = json_schema.get("properties", {})

        attributes: list[dict[str, Any]] = []
        for key, prop in properties.items():
            attr = self._map_property(key, prop)
            if attr is not None:
                attr["required"] = key in json_schema.get("required", [])
                attributes.append(attr)

        return AssetTypeDraft(
            code=self._derive_code(json_schema),
            name=json_schema.get("title") or "Asset Type",
            description=json_schema.get("description", ""),
            attributes=attributes,
            source_schema_id=source_schema_id,
            source_schema_version=json_schema.get("version") or "1",
            json_schema_snapshot=json_schema,
        )

    def _derive_code(self, json_schema: dict[str, Any]) -> str:
        title = json_schema.get("title") or "AssetType"
        return "".join(ch if ch.isalnum() else "_" for ch in title).strip("_")[:50]

    def _map_property(self, key: str, prop: dict[str, Any]) -> dict[str, Any] | None:
        prop_type = prop.get("type") if isinstance(prop, dict) else None
        if not isinstance(prop_type, str) or prop_type not in self.SUPPORTED_TYPES:
            self.warnings.append(f"Property '{key}': unsupported type '{prop_type}', skipped")
            return None

        data_type = "date" if prop.get("format") == "date" else prop_type
        enum_values = prop.get("enum") if prop_type in ("string", "integer") else None
        unit = prop.get("unit")

        return {
            "key": key,
            "label": prop.get("description") or key,
            "data_type": data_type,
            "required": False,  # required is handled at AssetType level
            "searchable": key == SUPPORTED_WORK,
            "unit": unit,
            "enum_values": enum_values,
            "help_text": prop.get("description"),
        }


__all__ = ["JsonSchemaMapper"]
