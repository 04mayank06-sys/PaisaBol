from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite:///./paisabol.db"
    FRONTEND_URL: str = "http://localhost:3000"
    SARVAM_API_KEY: str = ""
    MOCK_AI: bool = True
    DEMO_USER_EMAIL: str = "demo@paisabol.app"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()