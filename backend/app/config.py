from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite:///./paisabol.db"
    FRONTEND_URL: str = "http://localhost:5173"

    SARVAM_API_KEY: str = ""
    MOCK_AI: bool = True

    DEMO_USER_EMAIL: str = "demo@paisabol.app"

    SECRET_KEY: str = ""
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )


settings = Settings()