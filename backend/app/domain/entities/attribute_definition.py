"""Domain entity: AttributeDefinition."""

from __future__ import annotations


class AttributeDefinition:
    """A single validated attribute of an AssetType."""

    def __init__(
        self,
        key: str,
        label: str,
        data_type: str,
        required: bool = False,
        searchable: bool = False,
        unit: str | None = None,
        enum_values: list[str] | None = None,
        help_text: str | None = None,
    ) -> None:
        self.key = key
        self.label = label
        self.data_type = data_type
        self.required = required
        self.searchable = searchable
        self.unit = unit
        self.enum_values = list(enum_values) if enum_values is not None else None
        self.help_text = help_text


__all__ = ["AttributeDefinition"]
