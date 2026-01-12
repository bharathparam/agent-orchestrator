"""
Configuration settings
"""
import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    OPENROUTER_API_KEY: str = os.getenv("OPENROUTER_API_KEY", "")
    OPENROUTER_BASE_URL: str = os.getenv("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1")
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./agent_orchestrator.db")
    DEFAULT_MODEL: str = os.getenv("DEFAULT_MODEL", "google/gemini-2.0-flash-exp:free")
    
settings = Settings()
