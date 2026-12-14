"""Application-layer analysis service coordinating image validation, ML engine, and DTO mapping."""

from __future__ import annotations

import uuid
from time import perf_counter

from fastapi import UploadFile

from ..core.constants import (
    ERROR_INVALID_TARGET_CLASS,
    ERROR_MODEL_INFERENCE_FAILED,
    ERROR_MODEL_NOT_READY,
)
from ..ml.cognitive_engine import CognitiveEngine, InvalidTargetClassError
from ..ml.inference import InferenceError
from ..schemas.analysis import AnalysisResponse
from ..utils.images import image_to_png_data_uri
from ..utils.timing import elapsed_ms
from .image_service import ImageService


class ServiceDomainError(RuntimeError):
    """Domain error mapped cleanly to structured ErrorResponse."""

    def __init__(self, code: str, message: str, status_code: int) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


class AnalysisService:
    """Coordinates ephemeral upload decoding, CognitiveEngine run, and API response assembly."""

    def __init__(self, *, engine: CognitiveEngine | None, image_service: ImageService) -> None:
        self._engine = engine
        self._image_service = image_service

    async def analyze_upload(
        self,
        *,
        upload: UploadFile,
        gradcam_target_class: int | None = None,
    ) -> AnalysisResponse:
        if self._engine is None:
            raise ServiceDomainError(
                code=ERROR_MODEL_NOT_READY,
                message="خدمة النموذج غير جاهزة حاليًا لاستقبال طلبات التحليل.",
                status_code=503,
            )

        start = perf_counter()
        validated = await self._image_service.validate_and_decode(upload)

        try:
            output = self._engine.analyze(
                pil_image=validated.rgb_image,
                display_image=validated.display_image,
                gradcam_target_class=gradcam_target_class,
            )
        except InvalidTargetClassError as exc:
            raise ServiceDomainError(
                code=ERROR_INVALID_TARGET_CLASS,
                message="الفئة المستهدفة لـ Grad-CAM غير صالحة. يجب أن تكون رقمًا صحيحًا من 0 إلى 4.",
                status_code=400,
            ) from exc
        except InferenceError as exc:
            raise ServiceDomainError(
                code=ERROR_MODEL_INFERENCE_FAILED,
                message="تعذّر إتمام الاستدلال على الصورة المدخلة. يُرجى المحاولة مجددًا.",
                status_code=500,
            ) from exc

        original_uri = image_to_png_data_uri(validated.display_image)
        heatmap_uri = (
            image_to_png_data_uri(output.heatmap_image)
            if output.heatmap_image is not None
            else None
        )
        overlay_uri = (
            image_to_png_data_uri(output.overlay_image)
            if output.overlay_image is not None
            else None
        )

        # Generated ephemeral UUID analysisId (never exposes original filename or local path)
        analysis_id = f"rc-{uuid.uuid4().hex[:16]}"

        return AnalysisResponse(
            analysisId=analysis_id,
            predictedClassIndex=output.predicted_class_index,
            predictedClassName=output.predicted_class_name,
            predictedClassDisplayName=output.predicted_class_display_name,
            logits=output.logits,
            rawProbabilities=output.raw_probabilities,
            calibratedProbabilities=output.calibrated_probabilities,
            calibrationApplied=output.calibration_applied,
            calibrationStatus=output.calibration_status,
            confidence=output.confidence,
            normalizedEntropy=output.normalized_entropy,
            reviewRequired=output.review_required,
            reviewReasons=output.review_reasons,
            reviewStatus=output.review_status,
            confidenceThreshold=output.confidence_threshold,
            entropyThreshold=output.entropy_threshold,
            gradcamTargetClass=output.gradcam_target_class,
            gradcamTargetLayer=output.gradcam_target_layer,
            explanationAvailable=output.explanation_available,
            originalImageUrl=original_uri,
            gradcamHeatmapUrl=heatmap_uri,
            gradcamOverlayUrl=overlay_uri,
            warnings=output.warnings,
            modelVersion=output.model_version,
            checkpointHash=output.checkpoint_hash,
            preprocessingVersion=output.preprocessing_version,
            calibrationTemperature=output.calibration_temperature,
            device=output.device,
            precision=output.precision,
            processingTimeMs=elapsed_ms(start),
        )
