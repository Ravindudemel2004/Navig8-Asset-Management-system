"""Unit tests for the attribute validator domain rule."""

from __future__ import annotations

from app.domain.entities.attribute_definition import AttributeDefinition
from app.domain.rules.attribute_validator import AttributeValidator


def test_all_required_present_passes() -> None:
    defs = {
        "seats": AttributeDefinition("seats", "Seats", "integer", required=True),
        "name": AttributeDefinition("name", "Name", "string", required=False),
    }
    assert AttributeValidator(defs).validate({"seats": 40, "name": "Hall A"}) == []


def test_missing_required_attribute_reports_error() -> None:
    defs = {"seats": AttributeDefinition("seats", "Seats", "integer", required=True)}
    assert AttributeValidator(defs).validate({}) == ["Attribute 'seats' is required"]


def test_extra_keys_are_tolerated() -> None:
    defs = {"seats": AttributeDefinition("seats", "Seats", "integer", required=True)}
    assert AttributeValidator(defs).validate({"seats": 40, "unknown_key": "ignored"}) == []


def test_type_mismatch_reports_error() -> None:
    defs = {"seats": AttributeDefinition("seats", "Seats", "integer", required=True)}
    errors = AttributeValidator(defs).validate({"seats": "not-a-number"})
    assert any("expected integer" in error for error in errors)


def test_enum_value_outside_allowed_reports_error() -> None:
    defs = {
        "status": AttributeDefinition(
            "status",
            "Status",
            "string",
            required=True,
            enum_values=["available", "maintenance"],
        )
    }
    errors = AttributeValidator(defs).validate({"status": "broken"})
    assert any("not in allowed enum" in error for error in errors)


def test_bool_not_counted_as_integer() -> None:
    defs = {"flag": AttributeDefinition("flag", "Flag", "integer", required=True)}
    errors = AttributeValidator(defs).validate({"flag": True})
    assert any("expected integer" in error for error in errors)


def test_null_value_for_optional_attribute_is_allowed() -> None:
    defs = {"seats": AttributeDefinition("seats", "Seats", "integer", required=False)}
    assert AttributeValidator(defs).validate({"seats": None}) == []
