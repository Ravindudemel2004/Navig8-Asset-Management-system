"""Application configuration loaded from environment variables."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

Environment = Literal["local", "staging", "production", "test"]


class Settings(BaseSettings):
    """Central application settings.

    All values can be overridden through environment variables (case-insensitive).
    Secrets must never be committed; use `.env` locally and CI/CD secrets in
    deployed environments.
    """

    model_config = SettingsConfigDict(
        env_file=(Path(__file__).resolve().parents[3] / ".env", ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # --- Application ---
    app_name: str = "Navig8 EFac"
    environment: Environment = "local"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"

    # --- Database ---
    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/navig8"
    db_echo: bool = False
    db_pool_size: int = 10
    db_max_overflow: int = 20

    # --- Auth ---
    jwt_secret_key: str = "change-me-in-production-min-32-chars"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60

    # --- CORS ---
    cors_origins: str = "http://localhost:5173,http://localhost:5174"

    # --- Property Schema Generator gateway ---
    schema_generator_base_url: str = "http://schema-generator-backend:8000/api/v1"
    generator_secret_key: str = ""
    schema_generator_timeout_seconds: int = 10
    schema_generator_max_retries: int = 3

    # --- Media / asset photos ---
    media_dir: str = "media"
    media_url_prefix: str = "/media"
    media_max_upload_mb: int = 10

    @field_validator("debug", mode="before")
    @classmethod
    def normalize_debug(cls, value: object) -> object:
        return False if value == "release" else value

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_production(self) -> bool:
        return self.environment == "production"


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance."""

    return Settings()


__all__ = ["Settings", "get_settings", "Environment"]
