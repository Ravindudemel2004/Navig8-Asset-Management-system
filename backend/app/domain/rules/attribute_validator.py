"""Attribute validation against registered AssetType definitions."""

from __future__ import annotations

from typing import Any

from app.domain.entities.attribute_definition import AttributeDefinition


class AttributeValidator:
    """Validate asset attribute JSON against its type's AttributeDefinitions."""

    def __init__(self, definitions: dict[str, AttributeDefinition]) -> None:
        self.definitions = definitions

    def validate(self, attributes: dict[str, Any]) -> list[str]:
        """Return a list of error strings; empty means valid."""

        errors: list[str] = []

        for key, definition in self.definitions.items():
            value = attributes.get(key)
            if definition.required and (value is None or value == ""):
                errors.append(f"Attribute '{key}' is required")
                continue
            if value is None:
                continue
            if not self._check_type(key, value, definition):
                errors.append(
                    f"Attribute '{key}' expected {definition.data_type}, got {type(value).__name__}"
                )
                continue
            if definition.enum_values is not None and value not in definition.enum_values:
                errors.append(
                    f"Attribute '{key}' value '{value}' not in allowed enum: {definition.enum_values}"
                )

        # Extra keys not in definitions are tolerated (open schema) but not validated.
        return errors

    def _check_type(self, key: str, value: Any, definition: AttributeDefinition) -> bool:
        dt = definition.data_type.lower()
        if dt == "string":
            return isinstance(value, str)
        if dt == "integer":
            return isinstance(value, int) and not isinstance(value, bool)
        if dt == "number":
            return isinstance(value, (int, float)) and not isinstance(value, bool)
        if dt == "boolean":
            return isinstance(value, bool)
        if dt == "date":
            return isinstance(value, str)  # ISO date string; could parse/validate
        if dt == "array":
            return isinstance(value, list)
        if dt == "object":
            return isinstance(value, dict)
        return True  # unknown type: defer to schema


__all__ = ["AttributeValidator"]
