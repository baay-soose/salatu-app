from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", 
        env_file_encoding="utf-8",
        extra="ignore",  # Ignore les vars d'env non déclarées (utile pour Railway)
    )

    # ===== Database =====
    DATABASE_URL: str = "sqlite+aiosqlite:///./salatu.db"  # default OK pour dev local

    # ===== JWT / Auth =====
    SECRET_KEY: str  # PAS de default → obligatoire en prod
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # ===== CORS =====
    CORS_ORIGINS: str = "http://localhost:5173"

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    # ===== Email (Resend) =====
    RESEND_API_KEY: str  # obligatoire
    EMAIL_FROM: str = "onboarding@resend.dev"
    EMAIL_FROM_NAME: str = "Niyya"

    # ===== Frontend URL (pour les liens dans les emails) =====
    FRONTEND_URL: str = "http://localhost:5173"

    # ===== Environment =====
    ENVIRONMENT: str = "development"  # "development" | "production"

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"


settings = Settings()