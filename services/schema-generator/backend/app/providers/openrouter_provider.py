import asyncio
from typing import Any

import httpx

from app.providers.base import AIProvider, AIProviderConfig, AIProviderFactory, AIResponse


class OpenRouterProvider(AIProvider):
    def __init__(self, config: AIProviderConfig):
        super().__init__(config)
        self.url = "https://openrouter.ai/api/v1/chat/completions"

    async def generate_json(self, system_prompt: str, user_prompt: str, response_schema: dict[str, Any] | None = None, temperature: float = 0.1) -> AIResponse:
        output = {"type": "json_object"} if not response_schema else {
            "type": "json_schema",
            "json_schema": {"name": "schema_output", "schema": response_schema, "strict": True},
        }
        payload = {
            "model": self.config.model, "temperature": temperature, "max_tokens": 4000,
            "response_format": output,
            "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}],
        }
        async with httpx.AsyncClient(timeout=120) as client:
            for attempt in range(3):
                try:
                    result = await client.post(self.url,headers={"Authorization": f"Bearer {self.config.api_key}"},json=payload)
                    result.raise_for_status()
                    data = result.json()
                    content = data["choices"][0]["message"]["content"]
                    if content:
                        return AIResponse(content=content,provider=self.config.provider,model=self.config.model,usage=data.get("usage"))
                except httpx.HTTPStatusError as exc:
                    if exc.response.status_code < 500 and exc.response.status_code != 429:
                        raise RuntimeError(f"OpenRouter returned HTTP {exc.response.status_code}") from exc
                except httpx.TransportError:
                    pass
                if attempt < 2:
                    await asyncio.sleep(2 ** attempt)
        raise RuntimeError("OpenRouter could not complete the generation request")

    async def validate_connection(self) -> bool:
        async with httpx.AsyncClient(timeout=15) as client:
            try:
                response = await client.get("https://openrouter.ai/api/v1/key",headers={"Authorization":f"Bearer {self.config.api_key}"})
                return response.is_success
            except httpx.HTTPError:
                return False


AIProviderFactory.register("openrouter", OpenRouterProvider)

