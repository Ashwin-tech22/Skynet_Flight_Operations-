import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Skynet Flight Operations SaaS"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "super_secret_sky_operations_key_13579")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day
    ALGORITHM: str = "HS256"
    
    # Defaults to SQLite local database file
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./skynet.db")

    class Config:
        case_sensitive = True

settings = Settings()
