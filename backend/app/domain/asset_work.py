"""Supported work is a list of short, searchable task descriptions."""

from typing import Any

SUPPORTED_WORK = "supported_work"


def normalize_supported_work(value: object) -> list[str]:
    if not isinstance(value, list) or len(value) > 40:
        raise ValueError("Supported work must be a list of up to 40 tasks.")
    tasks: dict[str, str] = {}
    for task in value:
        if not isinstance(task, str) or not (label := " ".join(task.split())) or len(label) > 160:
            raise ValueError("Each supported task must be text between 1 and 160 characters.")
        tasks.setdefault(label.casefold(), label)
    return list(tasks.values())


def supported_work_defaults(snapshot: dict[str, Any] | None) -> list[str]:
    properties = (snapshot or {}).get("properties", {})
    field = properties.get(SUPPORTED_WORK) if isinstance(properties, dict) else None
    if isinstance(field, dict):
        try:
            return normalize_supported_work(field.get("default", []))
        except ValueError:
            pass
    return []
