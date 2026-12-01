import json
from typing import Any
from datetime import datetime


def json_serializer(obj: Any) -> Any:
    if isinstance(obj, datetime):
        return obj.isoformat()
    raise TypeError(f"Type {type(obj)} not serializable")


def safe_json_dumps(obj: Any, **kwargs) -> str:
    return json.dumps(obj, default=json_serializer, **kwargs)


def safe_json_loads(s: str) -> Any:
    return json.loads(s)


__all__ = ["json_serializer", "safe_json_dumps", "safe_json_loads"]