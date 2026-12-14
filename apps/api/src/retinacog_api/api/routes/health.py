"""Liveness and readiness endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Response

from ...core.constants import API_VERSION, SERVICE_NAME
from ...core.lifespan import AppContainer
from ...schemas.health import HealthResponse, ReadinessResponse
from ...services.model_service import ModelService
from ..dependencies import get_optional_container

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse, summary="Liveness probe")
async def health() -> HealthResponse:
    """Liveness check: succeeds as soon as the FastAPI process is serving HTTP."""
    return HealthResponse(
        status="ok",
        service=SERVICE_NAME,
        version=API_VERSION,
    )


@router.get(
    "/ready",
    response_model=ReadinessResponse,
    summary="Readiness probe",
    responses={503: {"model": ReadinessResponse}},
)
async def ready(
    response: Response,
    container: AppContainer | None = Depends(get_optional_container),
) -> ReadinessResponse:
    """Readiness check verifies model, hash, mapping, calibration, and Grad-CAM."""
    model_service = container.model_service if container is not None else ModelService(None)
    readiness = model_service.get_readiness()
    if not readiness.ready:
        response.status_code = 503
    return readiness
