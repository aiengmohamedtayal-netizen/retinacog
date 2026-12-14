"""Application lifespan and dependency container initialization."""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import dataclass

from fastapi import FastAPI

from ..ml.cognitive_engine import CognitiveEngine
from ..ml.inference import resolve_device
from ..ml.model import load_verified_checkpoint
from ..services.analysis_service import AnalysisService
from ..services.artifact_service import verify_local_model
from ..services.image_service import ImageService
from ..services.model_service import ModelService
from .config import Settings, get_settings
from .logging import configure_logging, get_logger

logger = get_logger("retinacog_api.lifespan")


@dataclass
class AppContainer:
    """Holds singleton runtime resources loaded once during application startup."""

    settings: Settings
    engine: CognitiveEngine | None
    model_service: ModelService
    analysis_service: AnalysisService
    image_service: ImageService


def build_container(settings: Settings) -> AppContainer:
    """Load and verify model artifact, architecture, preprocessing, calibration, and engine."""
    device = resolve_device(settings.device)
    verified = verify_local_model(
        settings.model_path,
        expected_sha256=settings.model_sha256,
        expected_size_bytes=settings.model_size_bytes,
    )
    bundle = load_verified_checkpoint(
        verified.path,
        expected_sha256=settings.model_sha256,
        expected_size_bytes=settings.model_size_bytes,
        device=device,
    )
    engine = CognitiveEngine(
        model_bundle=bundle,
        device=device,
        temperature=settings.temperature,
        confidence_threshold=settings.confidence_threshold,
        entropy_threshold=settings.entropy_threshold,
        gradcam_enabled=settings.gradcam_enabled,
    )
    checks = engine.readiness_checks()
    if not all(checks.values()):
        raise RuntimeError(f"CognitiveEngine readiness check failed at startup: {checks}")

    image_service = ImageService(
        max_upload_bytes=settings.max_upload_bytes,
        display_max_side=settings.display_image_max_side,
    )
    model_service = ModelService(engine)
    analysis_service = AnalysisService(engine=engine, image_service=image_service)

    logger.info(
        "CognitiveEngine initialized and verified at startup",
        extra={
            "model_ready": True,
            "device": str(device),
        },
    )
    return AppContainer(
        settings=settings,
        engine=engine,
        model_service=model_service,
        analysis_service=analysis_service,
        image_service=image_service,
    )


@asynccontextmanager
async def app_lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Load heavy ML resources once at startup unless a test container was injected."""
    settings: Settings = getattr(app.state, "settings", None) or get_settings()
    configure_logging(settings.log_level)

    if getattr(app.state, "container", None) is None:
        app.state.container = build_container(settings)

    try:
        yield
    finally:
        container: AppContainer | None = getattr(app.state, "container", None)
        if container is not None and container.engine is not None:
            container.engine.close()
