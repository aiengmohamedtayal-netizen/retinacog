"""Model metadata endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from ...schemas.model import ModelInfoResponse
from ...services.model_service import ModelService
from ..dependencies import get_model_service

router = APIRouter(prefix="/api/v1", tags=["model"])


@router.get("/model", response_model=ModelInfoResponse, summary="Verified model metadata")
async def get_model_info(
    model_service: ModelService = Depends(get_model_service),
) -> ModelInfoResponse:
    """Return frozen EfficientNet-B0 metadata, thresholds, and verified benchmark disclaimers."""
    if not model_service.is_ready():
        raise HTTPException(status_code=503, detail="Model service is not ready")
    return model_service.get_model_info()
