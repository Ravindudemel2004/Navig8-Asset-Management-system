from typing import Generator
from fastapi import Depends
from app.services import SchemaService, AIService


_ai_service: AIService | None = None


def get_schema_service() -> SchemaService:
    return SchemaService()


def get_ai_service() -> AIService:
    global _ai_service
    if _ai_service is None:
        _ai_service = AIService()
    return _ai_service


__all__ = ["get_schema_service", "get_ai_service"]