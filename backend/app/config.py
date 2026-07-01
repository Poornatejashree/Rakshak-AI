import os
from pydantic_settings import BaseSettings
from pydantic import Field

class Settings(BaseSettings):
    DATABASE_URL: str = Field(default="sqlite:///./rakshak.db")
    JWT_SECRET_KEY: str = Field(default="45c43d7890f5c9e2b17a6a4cb9d8e3b12365e90d238cb20dbe4910cfab5ef8ea")
    ALGORITHM: str = Field(default="HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=60)

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
