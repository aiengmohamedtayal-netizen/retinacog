"""Environment-driven settings with strict startup validation."""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from .constants import (
    DEFAULT_CONFIDENCE_THRESHOLD,
    DEFAULT_ENTROPY_THRESHOLD,
    DEFAULT_TEMPERATURE,
    EXPECTED_CHECKPOINT_SHA256,
    EXPECTED_CHECKPOINT_SIZE_BYTES,
    REFERENCE_PRECISION,
)

API_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    """Application settings loaded from RETINACOG_* environment variables."""

    model_config = SettingsConfigDict(
        env_prefix="RETINACOG_",
        env_file=str(API_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    env: Literal["development", "test", "production"] = "development"
    host: str = "0.0.0.0"
    port: int = Field(default=8000, ge=1, le=65535)
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"

    model_path: Path = Field(default_factory=lambda: API_ROOT / "model" / "best_model.pth")
    model_url: str = ""
    model_sha256: str = EXPECTED_CHECKPOINT_SHA256
    model_size_bytes: int = Field(default=EXPECTED_CHECKPOINT_SIZE_BYTES, gt=0)

    device: Literal["auto", "cpu", "cuda"] = "auto"
    precision: Literal["float32"] = REFERENCE_PRECISION

    max_upload_mb: int = Field(default=10, ge=1, le=50)
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    temperature: float = DEFAULT_TEMPERATURE
    confidence_threshold: float = DEFAULT_CONFIDENCE_THRESHOLD
    entropy_threshold: float = DEFAULT_ENTROPY_THRESHOLD
    gradcam_enabled: bool = True

    model_download_timeout_sec: int = Field(default=120, ge=5, le=1800)
    display_image_max_side: int = Field(default=640, ge=224, le=1024)

    @field_validator("model_sha256")
    @classmethod
    def validate_sha256(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if len(cleaned) != 64 or any(ch not in "0123456789abcdef" for ch in cleaned):
            raise ValueError("RETINACOG_MODEL_SHA256 must be a valid 64-character hex digest")
        return cleaned

    @field_validator("temperature")
    @classmethod
    def validate_temperature(cls, value: float) -> float:
        if not math.isfinite(value) or value <= 0.0:
            raise ValueError("RETINACOG_TEMPERATURE must be a finite positive number")
        return float(value)

    @field_validator("confidence_threshold", "entropy_threshold")
    @classmethod
    def validate_unit_threshold(cls, value: float) -> float:
        if not math.isfinite(value) or not (0.0 <= value <= 1.0):
            raise ValueError("Threshold must be finite and within [0.0, 1.0]")
        return float(value)

    @field_validator("model_path")
    @classmethod
    def resolve_model_path(cls, value: Path) -> Path:
        """Resolve relative paths against apps/api so cwd never matters."""
        expanded = value.expanduser()
        return expanded if expanded.is_absolute() else (API_ROOT / expanded).resolve()

    @model_validator(mode="after")
    def validate_production_cors(self) -> Settings:
        origins = self.parsed_cors_origins
        if self.env == "production":
            if not origins or "*" in origins:
                raise ValueError(
                    "RETINACOG_CORS_ORIGINS cannot be empty or wildcard '*' in production"
                )
        return self

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024

    @property
    def parsed_cors_origins(self) -> list[str]:
        raw = self.cors_origins.strip()
        if not raw:
            return []
        if raw.startswith("["):
            parsed = json.loads(raw)
            if not isinstance(parsed, list):
                raise ValueError("RETINACOG_CORS_ORIGINS JSON value must be a list")
            return [str(item).strip().rstrip("/") for item in parsed if str(item).strip()]
        return [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]


def get_settings() -> Settings:
    """Create and validate Settings from environment."""
    return Settings()
