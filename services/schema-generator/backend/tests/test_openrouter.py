import json
from unittest.mock import AsyncMock

import httpx
import pytest

from app.providers.base import AIProviderConfig
from app.providers.openrouter_provider import OpenRouterProvider


@pytest.fixture
def transport(monkeypatch):
    def install(handler):
        client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        monkeypatch.setattr(httpx, "AsyncClient", lambda **kwargs: client)
    monkeypatch.setattr("app.providers.openrouter_provider.asyncio.sleep", AsyncMock())
    return install


@pytest.fixture
def provider():
    return OpenRouterProvider(AIProviderConfig(provider="openrouter", api_key="test", model="openrouter/free"))


@pytest.mark.asyncio
@pytest.mark.parametrize("schema", [None, {"type": "object"}])
async def test_generate_json(provider, transport, schema):
    def handler(request):
        assert request.headers["Authorization"] == "Bearer test"
        payload = json.loads(request.content)
        assert payload["response_format"]["type"] == ("json_schema" if schema else "json_object")
        assert payload["model"] == provider.config.model
        return httpx.Response(200,json={"choices":[{"message":{"content":"{}"}}],"usage":{"total_tokens":5}})
    transport(handler)
    result = await provider.generate_json("System","Request",schema)
    assert result.content == "{}"
    assert result.usage == {"total_tokens":5}


@pytest.mark.asyncio
@pytest.mark.parametrize("status,attempts", [(401,1),(400,1),(404,1),(429,3),(500,3),(503,3),(None,3)])
async def test_provider_failure(provider,transport,status,attempts):
    calls = []
    def handler(request):
        calls.append(request)
        if status is None:
            raise httpx.ConnectError("offline")
        return httpx.Response(status)
    transport(handler)
    with pytest.raises(RuntimeError):
        await provider.generate_json("System","Request")
    assert len(calls) == attempts


@pytest.mark.asyncio
@pytest.mark.parametrize("status",[200,401])
async def test_validate_connection(provider,transport,status):
    transport(lambda request: httpx.Response(status))
    assert await provider.validate_connection() == (status == 200)

