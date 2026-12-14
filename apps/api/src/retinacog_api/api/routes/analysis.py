"""Retinal image analysis endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, UploadFile

from ...schemas.analysis import AnalysisResponse
from ...schemas.errors import ErrorResponse
from ...services.analysis_service import AnalysisService
from ..dependencies import get_analysis_service

router = APIRouter(prefix="/api/v1", tags=["analysis"])


@router.post(
    "/analyze",
    response_model=AnalysisResponse,
    summary="Analyze retinal fundus image (experimental)",
    responses={
        400: {"model": ErrorResponse},
        413: {"model": ErrorResponse},
        415: {"model": ErrorResponse},
        422: {"model": ErrorResponse},
        500: {"model": ErrorResponse},
        503: {"model": ErrorResponse},
    },
)
async def analyze_image(
    file: UploadFile = File(..., description="Retinal image file (image/jpeg or image/png)"),
    gradcam_target_class: int | None = Form(
        default=None,
        description="Optional Grad-CAM target class index in 0..4 (defaults to predicted class)",
    ),
    analysis_service: AnalysisService = Depends(get_analysis_service),
) -> AnalysisResponse:
    """Run preprocessing, frozen inference, uncertainty, review policy, and Grad-CAM."""
    return await analysis_service.analyze_upload(
        upload=file,
        gradcam_target_class=gradcam_target_class,
    )
