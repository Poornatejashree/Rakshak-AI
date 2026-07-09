import os
from pathlib import Path
from typing import Optional
from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_PATH = Path(__file__).resolve().parents[1] / ".env"

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ENV_PATH,
        env_file_encoding="utf-8",
        extra="ignore"
    )

    DATABASE_URL: Optional[str] = None

    # Database settings - individual parameters
    DB_USER: str = "postgres"
    DB_PASSWORD: str = ""
    DB_HOST: str = "localhost"
    DB_PORT: str = "5432"
    DB_NAME: str = "rakshak_ai"
    
    # JWT settings
    JWT_SECRET_KEY: str = "change-this-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # Logging settings
    LOG_LEVEL: str = "INFO"

    # Neo4j settings
    NEO4J_URI: str = "bolt://localhost:7687"
    NEO4J_USER: str = "neo4j"
    NEO4J_PASSWORD: str = "password"

    @property
    def SQLALCHEMY_DATABASE_URI(self) -> str:
        if self.DATABASE_URL:
            return self.DATABASE_URL

        # Construct PostgreSQL URL dynamically
        from sqlalchemy.engine import URL
        return str(URL.create(
            drivername="postgresql+psycopg2",
            username=self.DB_USER,
            password=self.DB_PASSWORD,
            host=self.DB_HOST,
            port=int(self.DB_PORT),
            database=self.DB_NAME,
        ))

    @model_validator(mode="after")
    def validate_database_settings(self) -> "Settings":
        if self.DATABASE_URL:
            # We have a direct connection URL
            return self

        # Validate that individual settings are present
        required_fields = {
            "DB_USER": self.DB_USER,
            "DB_HOST": self.DB_HOST,
            "DB_PORT": self.DB_PORT,
            "DB_NAME": self.DB_NAME,
        }
        missing = [name for name, value in required_fields.items() if not value]
        if missing:
            raise ValueError(
                f"Missing required database settings: {', '.join(missing)}. "
                "Provide DATABASE_URL or set DB_USER, DB_PASSWORD, DB_HOST, DB_PORT, DB_NAME."
            )

        try:
            int(self.DB_PORT)
        except ValueError as exc:
            raise ValueError("DB_PORT must be a valid integer.") from exc

        return self

settings = Settings()

