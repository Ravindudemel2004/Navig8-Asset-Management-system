from typing import Dict, Any, List, Set
from app.models.proposal import PropertySchemaField


class SchemaValidationError(Exception):
    def __init__(self, errors: List[str]):
        self.errors = errors
        super().__init__("; ".join(errors))


SUPPORTED_TYPES = {"string", "integer", "number", "boolean", "date", "array", "object"}
SUPPORTED_WORK = "supported_work"

MANDATORY_FIELDS = {
    "property_id": PropertySchemaField(
        name="property_id",
        type="string",
        description="Unique system-generated identifier for the property",
        required=True,
        constraints={"system_managed": True},
    ),
    "name": PropertySchemaField(
        name="name",
        type="string",
        description="Name of the property",
        required=True,
    ),
    "location": PropertySchemaField(
        name="location",
        type="string",
        description="Location of the property",
        required=True,
    ),
    SUPPORTED_WORK: PropertySchemaField(
        name=SUPPORTED_WORK,
        type="array",
        description="Supported work",
        required=True,
        constraints={"minItems": 1, "maxItems": 40, "items": {"type": "string", "minLength": 1, "maxLength": 160}},
    ),
}


def supported_work_suggestions(schema: Dict[str, Any]) -> List[str]:
    value = schema.get(SUPPORTED_WORK)
    if value is None:
        field = next(
            (field for field in schema.get("fields", []) if field.get("name") == SUPPORTED_WORK),
            {},
        )
        value = field.get("default", field.get("example"))
    if value is None:
        value = (schema.get("json_schema") or {}).get("properties", {}).get(SUPPORTED_WORK, {}).get("default")
    if not isinstance(value, list):
        return []
    tasks: dict[str, str] = {}
    for item in value:
        if isinstance(item, str) and (task := " ".join(item.split())) and len(task) <= 160:
            tasks.setdefault(task.casefold(), task)
        if len(tasks) == 40:
            break
    return list(tasks.values())


def supported_work_field(tasks: List[str]) -> Dict[str, Any]:
    field = MANDATORY_FIELDS[SUPPORTED_WORK].model_dump()
    if tasks:
        field["default"] = tasks
    return field


def validate_field_name(name: str, existing_names: Set[str]) -> List[str]:
    errors = []
    if not name or not name.strip():
        errors.append("Field name cannot be empty")
    if name in existing_names:
        errors.append(f"Duplicate field name: {name}")
    if name in MANDATORY_FIELDS:
        errors.append(f"Field name '{name}' is reserved for mandatory fields")
    return errors


def validate_field_type(field_type: str) -> List[str]:
    errors = []
    if field_type not in SUPPORTED_TYPES:
        errors.append(f"Unsupported field type: {field_type}. Supported types: {', '.join(SUPPORTED_TYPES)}")
    return errors


def validate_constraints(field_type: str, constraints: Dict[str, Any]) -> List[str]:
    errors = []
    if field_type == "string":
        if "minLength" in constraints and not isinstance(constraints["minLength"], int):
            errors.append("minLength must be an integer")
        if "maxLength" in constraints and not isinstance(constraints["maxLength"], int):
            errors.append("maxLength must be an integer")
        if "pattern" in constraints and not isinstance(constraints["pattern"], str):
            errors.append("pattern must be a string")
    elif field_type in ("integer", "number"):
        if "minimum" in constraints and not isinstance(constraints["minimum"], (int, float)):
            errors.append("minimum must be a number")
        if "maximum" in constraints and not isinstance(constraints["maximum"], (int, float)):
            errors.append("maximum must be a number")
        if "multipleOf" in constraints and not isinstance(constraints["multipleOf"], (int, float)):
            errors.append("multipleOf must be a number")
    elif field_type == "array":
        if "minItems" in constraints and not isinstance(constraints["minItems"], int):
            errors.append("minItems must be an integer")
        if "maxItems" in constraints and not isinstance(constraints["maxItems"], int):
            errors.append("maxItems must be an integer")
        if "items" in constraints and not isinstance(constraints["items"], dict):
            errors.append("items must be an object defining the array item schema")
    elif field_type == "object":
        if "properties" in constraints and not isinstance(constraints["properties"], dict):
            errors.append("properties must be an object")
        if "required" in constraints and not isinstance(constraints["required"], list):
            errors.append("required must be an array of strings")
    return errors


def validate_schema_fields(fields: List[Dict[str, Any]]) -> List[str]:
    errors = []
    seen_names: Set[str] = set()

    for i, field in enumerate(fields):
        prefix = f"Field {i + 1}"
        name = field.get("name", "")
        field_type = field.get("type", "")
        constraints = field.get("constraints", {})

        errors.extend([f"{prefix}: {e}" for e in validate_field_name(name, seen_names)])
        errors.extend([f"{prefix}: {e}" for e in validate_field_type(field_type)])
        errors.extend([f"{prefix}: {e}" for e in validate_constraints(field_type, constraints)])

        seen_names.add(name)

    return errors


def enforce_mandatory_fields(fields: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    existing_names = {f.get("name") for f in fields}
    result = list(fields)

    for mandatory_name, mandatory_field in MANDATORY_FIELDS.items():
        if mandatory_name not in existing_names:
            result.insert(0, mandatory_field.model_dump())
        else:
            for i, field in enumerate(result):
                if field.get("name") == mandatory_name:
                    result[i] = mandatory_field.model_dump()
                    break

    return result


def validate_and_enforce_schema(schema: Dict[str, Any]) -> Dict[str, Any]:
    errors = []

    if "fields" not in schema:
        errors.append("Schema must contain 'fields' array")
        return {"valid": False, "errors": errors}

    fields = schema.get("fields", [])
    custom_fields = [field for field in fields if field.get("name") not in MANDATORY_FIELDS]
    errors.extend(validate_schema_fields(custom_fields))

    if errors:
        return {"valid": False, "errors": errors}

    tasks = supported_work_suggestions(schema)
    schema.pop(SUPPORTED_WORK, None)
    schema["fields"] = [
        supported_work_field(tasks) if field["name"] == SUPPORTED_WORK else field
        for field in enforce_mandatory_fields(custom_fields)
    ]

    return {"valid": True, "schema": schema, "errors": []}


def generate_json_schema(schema_def: Dict[str, Any]) -> Dict[str, Any]:
    properties = {}
    required = []

    for field in schema_def.get("fields", []):
        field_schema = {"type": field["type"]}
        if field.get("description"):
            field_schema["description"] = field["description"]
        if field.get("unit"):
            field_schema["unit"] = field["unit"]
        if field.get("example"):
            field_schema["example"] = field["example"]
        if "default" in field:
            field_schema["default"] = field["default"]

        constraints = field.get("constraints", {})
        for key, value in constraints.items():
            if key in ("minLength", "maxLength", "pattern", "minimum", "maximum", "multipleOf", "minItems", "maxItems"):
                field_schema[key] = value

        if field["type"] == "array" and "items" in constraints:
            field_schema["items"] = constraints["items"]
        if field["type"] == "object" and "properties" in constraints:
            field_schema["properties"] = constraints["properties"]
            if "required" in constraints:
                field_schema["required"] = constraints["required"]

        properties[field["name"]] = field_schema

        if field.get("required", False):
            required.append(field["name"])

    return {
        "$schema": "http://json-schema.org/draft-07/schema#",
        "type": "object",
        "title": schema_def.get("name", "PropertySchema"),
        "description": schema_def.get("description", ""),
        "properties": properties,
        "required": required,
        "additionalProperties": False,
    }


def ensure_supported_work(schema: Dict[str, Any]) -> Dict[str, Any]:
    """Add the work field when serving older approved schema snapshots."""
    field = supported_work_field(supported_work_suggestions(schema))
    fields = [item for item in schema.get("fields", []) if item.get("name") != SUPPORTED_WORK]
    updated = {**schema, "fields": [*fields, field]}
    json_schema = schema.get("json_schema") or generate_json_schema(updated)
    work_property = generate_json_schema({"fields": [field]})["properties"][SUPPORTED_WORK]
    updated["json_schema"] = {
        **json_schema,
        "properties": {**json_schema.get("properties", {}), SUPPORTED_WORK: work_property},
        "required": list(dict.fromkeys([*json_schema.get("required", []), SUPPORTED_WORK])),
    }
    return updated


__all__ = [
    "SchemaValidationError",
    "SUPPORTED_TYPES",
    "MANDATORY_FIELDS",
    "validate_field_name",
    "validate_field_type",
    "validate_constraints",
    "validate_schema_fields",
    "enforce_mandatory_fields",
    "validate_and_enforce_schema",
    "generate_json_schema",
]
