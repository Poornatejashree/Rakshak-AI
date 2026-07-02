import os
from pathlib import Path
from urllib.parse import urlparse
from dotenv import load_dotenv

ENV_PATH = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(dotenv_path=ENV_PATH)

class Settings:
    DATABASE_URL: str = os.getenv("DATABASE_URL", "")

    # Database settings - individual parameters
    DB_USER: str = os.getenv("DB_USER", "postgres")
    DB_PASSWORD: str = os.getenv("DB_PASSWORD", "")
    DB_HOST: str = os.getenv("DB_HOST", "localhost")
    DB_PORT: str = os.getenv("DB_PORT", "5432")
    DB_NAME: str = os.getenv("DB_NAME", "rakshak_ai")
    
    # JWT settings
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "change-this-in-production")
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 30))

    def validate_database_settings(self) -> None:
        if self.DATABASE_URL:
            parsed_url = urlparse(self.DATABASE_URL)
            try:
                port = parsed_url.port
            except ValueError as exc:
                raise ValueError("DATABASE_URL has an invalid database port.") from exc

            missing = []
            if not parsed_url.username:
                missing.append("username")
            if not parsed_url.password:
                missing.append("password")
            if not parsed_url.hostname:
                missing.append("host")
            if not port:
                missing.append("port")
            if not parsed_url.path.strip("/"):
                missing.append("database")

            if missing:
                raise ValueError(
                    "DATABASE_URL is missing required database connection parts: "
                    + ", ".join(missing)
                )
            return

        required = {
            "DB_USER": self.DB_USER,
            "DB_PASSWORD": self.DB_PASSWORD,
            "DB_HOST": self.DB_HOST,
            "DB_PORT": self.DB_PORT,
            "DB_NAME": self.DB_NAME,
        }
        missing = [name for name, value in required.items() if not value]
        if missing:
            raise ValueError(
                "Missing required database environment variables: "
                + ", ".join(missing)
            )

        try:
            int(self.DB_PORT)
        except ValueError as exc:
            raise ValueError("DB_PORT must be a valid integer.") from exc

settings = Settings()
