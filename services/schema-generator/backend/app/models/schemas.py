from pydantic import BaseModel


class PropertyField(BaseModel):
    name: str
    field_type: str
    required: bool = False
    description: str = ""
    default: object = None


class PropertySchema(BaseModel):
    id: str
    name: str
    description: str
    fields: list[PropertyField]


__all__ = ["PropertySchema", "PropertyField"]