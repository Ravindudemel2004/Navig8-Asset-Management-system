"""Unit tests for the JSON Schema to AssetTypeDraft mapper."""

from __future__ import annotations

from app.domain.json_schema_mapper import JsonSchemaMapper


def test_map_supported_types() -> None:
    schema = {
        "title": "Microscope",
        "description": "A lab microscope",
        "required": ["magnification"],
        "properties": {
            "magnification": {"type": "integer", "description": "Magnification power"},
            "name": {"type": "string"},
            "active": {"type": "boolean"},
            "price": {"type": "number"},
            "sizes": {"type": "array"},
            "dimensions": {"type": "object"},
            "date": {"type": "date", "format": "date"},
        },
    }
    draft = JsonSchemaMapper().to_draft(schema, "sch-1")
    assert draft.code == "Microscope"
    assert draft.name == "Microscope"
    assert draft.description == "A lab microscope"
    keys = {attribute["key"] for attribute in draft.attributes}
    assert keys == {"magnification", "name", "active", "price", "sizes", "dimensions", "date"}
    attrs = {attribute["key"]: attribute for attribute in draft.attributes}
    assert attrs["magnification"]["required"] is True
    assert attrs["name"]["required"] is False


def test_unsupported_type_skipped_with_warning() -> None:
    schema = {
        "title": "Thing",
        "properties": {"good": {"type": "integer"}, "bad": {"type": "oneOf"}},
    }
    mapper = JsonSchemaMapper()
    draft = mapper.to_draft(schema, "sch-1")
    assert len(draft.attributes) == 1
    assert draft.attributes[0]["key"] == "good"
    assert any("unsupported type" in warning for warning in mapper.warnings)


def test_warnings_cleared_between_calls() -> None:
    mapper = JsonSchemaMapper()
    mapper.to_draft({"title": "A", "properties": {}}, "sch-1")
    assert mapper.warnings == []
