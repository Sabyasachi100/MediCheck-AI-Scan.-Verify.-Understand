import os
from typing import List
from dotenv import load_dotenv

# Automatically load .env from project root or workspace
root_env = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.env"))
if os.path.exists(root_env):
    load_dotenv(root_env)
else:
    load_dotenv()


class Settings:
    APP_NAME: str = os.getenv("APP_NAME", "MediCheck AI")
    APP_VERSION: str = os.getenv("APP_VERSION", "1.0.0")
    DEBUG: bool = os.getenv("DEBUG", "True").lower() in ("true", "1")
    API_V1_PREFIX: str = os.getenv("API_V1_PREFIX", "/api/v1")

    # Security & Auth
    SECRET_KEY: str = os.getenv("SECRET_KEY", "medicheck-super-secret-production-key-change-in-prod-2026")
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", str(60 * 24 * 7)))

    # Database: Supports SQLite for zero-config Windows execution, PostgreSQL for Docker/Prod
    _default_db = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../medicheck.db")).replace("\\", "/")
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{_default_db}")

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "*"
    ]

    # File Uploads
    UPLOAD_DIR: str = os.getenv(
        "UPLOAD_DIR",
        os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../data/uploads"))
    )
    DEMO_DATA_DIR: str = os.getenv(
        "DEMO_DATA_DIR",
        os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../data/demo"))
    )
    MAX_FILE_SIZE_MB: int = int(os.getenv("MAX_FILE_SIZE_MB", "15"))
    ALLOWED_EXTENSIONS: List[str] = ["jpg", "jpeg", "png", "webp"]

    # OCR Settings
    TESSERACT_CMD: str = os.getenv("TESSERACT_CMD", "")
    OCR_ENGINE_PREFERENCE: str = os.getenv("OCR_ENGINE_PREFERENCE", "auto")
    EXPIRY_WARNING_DAYS: int = int(os.getenv("EXPIRY_WARNING_DAYS", "60"))

    # AI / LLM Integration
    AI_PROVIDER: str = os.getenv("AI_PROVIDER", "local")  # 'local', 'gemini', 'openai'
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    LLM_MODEL: str = os.getenv("LLM_MODEL", "gemini-3.5-flash-lite")

    # Demo Mode
    DEMO_MODE: bool = os.getenv("DEMO_MODE", "True").lower() in ("true", "1")


settings = Settings()
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.DEMO_DATA_DIR, exist_ok=True)
