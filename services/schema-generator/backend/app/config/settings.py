from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # MongoDB
    MONGODB_URI: str = "mongodb://localhost:27017"
    DB_NAME: str = "property_schemas"

    # AI Provider
    AI_PROVIDER: str = "openrouter"
    AI_API_KEY: str = ""
    AI_MODEL: str = "openrouter/free"
    AI_BASE_URL: Optional[str] = None

    # OpenRouter specific
    OPENROUTER_API_KEY: Optional[str] = None
    OPENROUTER_MODEL: Optional[str] = None
    OPENROUTER_HTTP_REFERER: Optional[str] = None
    OPENROUTER_X_TITLE: Optional[str] = None

    # Security
    GENERATOR_SECRET_KEY: str = ""

    # CORS
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    # MCP
    MCP_HOST: str = "127.0.0.1"
    MCP_PORT: int = 8001

    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"


settings = Settings()
