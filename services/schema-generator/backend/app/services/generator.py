import json

from app.models import PropertyField, PropertySchema
from app.providers import DataProvider


class LLMSchemaService:
    def __init__(self, provider: DataProvider):
        self.provider = provider
        self._client = None

    def _get_client(self):
        if self._client is None:
            import litellm

            self._client = litellm
        return self._client

    async def generate(self, domain: str) -> PropertySchema:
        records = await self.provider.fetch(domain)
        system = "You generate JSON property schemas for real-estate listings."
        prompt = (
            f"Domain: {domain}\n"
            f"Sample records:\n{json.dumps(records[:5], default=str)[:4000]}\n\n"
            'Return JSON: {"id":"...","name":"...","description":"...","fields":[{"name":"...","field_type":"...","required":true,"description":"...","default":null}]}'
        )

        client = self._get_client()
        import os

        response = await client.acompletion(
            model=os.getenv("LLM_MODEL", "gpt-4o-mini"),
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": prompt},
            ],
            api_key=os.getenv("LITELLM_API_KEY"),
            response_format={"type": "json_object"},
        )
        content = response.choices[0].message.content
        return PropertySchema.model_validate_json(content)


__all__ = ["LLMSchemaService"]