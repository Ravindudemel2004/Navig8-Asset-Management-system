from uuid import uuid4

from fastapi import APIRouter

from app.models import PropertySchema
from app.services import LLMSchemaService

router = APIRouter()


@router.post("/schemas", response_model=PropertySchema)
async def generate_schema(domain: str):
    service = LLMSchemaService(provider=_mock_provider())
    schema = await service.generate(domain=domain)
    schema.id = str(uuid4())
    return schema


def _mock_provider():
    from app.providers import DataProvider

    class MockDataProvider(DataProvider):
        name = "mock"

        async def fetch(self, query: str):
            return [
                {"id": "1", "area": 1200, "bedrooms": 3, "bathrooms": 2},
                {"id": "2", "area": 850, "bedrooms": 2, "bathrooms": 1},
            ]

    return MockDataProvider()


__all__ = ["router"]