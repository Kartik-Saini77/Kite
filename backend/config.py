"""
Application configuration using Pydantic Settings.

Loads configuration from environment variables and an optional .env file.
Exports a singleton `settings` instance for use throughout the application.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings with sensible defaults for local development."""

    APP_NAME: str = "Kite"
    DATABASE_URL: str = "sqlite:///./kite.db"
    FRONTEND_URL: str = "http://localhost:3000"
    API_V1_PREFIX: str = "/api/v1"
    DEFAULT_USER_ID: int = 1
    DEBUG: bool = True

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


settings = Settings()
