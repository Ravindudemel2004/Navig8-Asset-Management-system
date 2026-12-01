from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
from pydantic import BaseModel


class AIProviderConfig(BaseModel):
    provider: str
    api_key: str
    model: str
    base_url: Optional[str] = None


class AIResponse(BaseModel):
    content: str
    provider: str
    model: str
    usage: Optional[Dict[str, Any]] = None


class AIProvider(ABC):
    def __init__(self, config: AIProviderConfig):
        self.config = config

    @abstractmethod
    async def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        response_schema: Optional[Dict[str, Any]] = None,
        temperature: float = 0.1,
    ) -> AIResponse:
        pass

    @abstractmethod
    async def validate_connection(self) -> bool:
        pass


class AIProviderFactory:
    _providers: Dict[str, type] = {}

    @classmethod
    def register(cls, name: str, provider_class: type):
        cls._providers[name.lower()] = provider_class

    @classmethod
    def create(cls, config: AIProviderConfig) -> AIProvider:
        provider_class = cls._providers.get(config.provider.lower())
        if not provider_class:
            raise ValueError(f"Unknown AI provider: {config.provider}")
        return provider_class(config)

    @classmethod
    def get_available_providers(cls) -> list[str]:
        return list(cls._providers.keys())


__all__ = ["AIProviderConfig", "AIResponse", "AIProvider", "AIProviderFactory"]