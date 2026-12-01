import litellm
from typing import Dict, Any, Optional
from app.providers.base import AIProvider, AIProviderConfig, AIResponse, AIProviderFactory


class LiteLLMProvider(AIProvider):
    def __init__(self, config: AIProviderConfig):
        super().__init__(config)
        litellm.api_key = config.api_key
        if config.base_url:
            litellm.api_base = config.base_url

    async def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        response_schema: Optional[Dict[str, Any]] = None,
        temperature: float = 0.1,
    ) -> AIResponse:
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ]

        kwargs = {
            "model": self.config.model,
            "messages": messages,
            "temperature": temperature,
            "api_key": self.config.api_key,
        }

        if self.config.base_url:
            kwargs["base_url"] = self.config.base_url

        if response_schema:
            kwargs["response_format"] = {
                "type": "json_schema",
                "json_schema": {"name": "schema_output", "schema": response_schema, "strict": True},
            }
        else:
            kwargs["response_format"] = {"type": "json_object"}

        try:
            response = await litellm.acompletion(**kwargs)
            content = response.choices[0].message.content
            usage = response.usage.model_dump() if response.usage else None
            return AIResponse(
                content=content,
                provider=self.config.provider,
                model=self.config.model,
                usage=usage,
            )
        except Exception as e:
            raise RuntimeError(f"AI generation failed: {str(e)}")

    async def validate_connection(self) -> bool:
        try:
            response = await litellm.acompletion(
                model=self.config.model,
                messages=[{"role": "user", "content": "ping"}],
                max_tokens=5,
                api_key=self.config.api_key,
            )
            return True
        except Exception:
            return False


AIProviderFactory.register("openai", LiteLLMProvider)
AIProviderFactory.register("azure", LiteLLMProvider)
AIProviderFactory.register("anthropic", LiteLLMProvider)
AIProviderFactory.register("google", LiteLLMProvider)
AIProviderFactory.register("gemini", LiteLLMProvider)
AIProviderFactory.register("deepseek", LiteLLMProvider)
AIProviderFactory.register("ollama", LiteLLMProvider)
AIProviderFactory.register("litellm", LiteLLMProvider)


__all__ = ["LiteLLMProvider"]