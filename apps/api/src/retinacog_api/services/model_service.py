"""Model metadata and readiness query service."""

from __future__ import annotations

from ..core.constants import (
    ACADEMIC_WARNING_EN,
    BEST_EPOCH,
    BEST_STAGE_DISPLAY,
    BEST_VALIDATION_MACRO_F1,
    CLASS_NAMES,
    CLASS_TO_INDEX,
    COURSE_TITLE,
    EXTERNAL_IDRID_ACCURACY,
    EXTERNAL_IDRID_CORRECT,
    EXTERNAL_IDRID_TOTAL,
    EXTERNAL_TEST_SPLIT_LABEL,
    GRADCAM_TARGET_LAYER,
    INPUT_SHAPE,
    INTERNAL_TEST_ACCURACY,
    INTERNAL_TEST_CORRECT,
    INTERNAL_TEST_SPLIT_LABEL,
    INTERNAL_TEST_TOTAL,
    KNOWN_LIMITATION,
    MODEL_ARCHITECTURE,
    MODEL_VERSION,
    N_CLASSES,
    PREPROCESSING_VERSION,
    PROJECT_NAME,
    REFERENCE_PRECISION,
)
from ..ml.cognitive_engine import CognitiveEngine
from ..schemas.health import ReadinessChecks, ReadinessResponse
from ..schemas.model import ModelInfoResponse, ReviewThresholdsInfo, SplitMetricSummary


class ModelService:
    """Provides readiness checks and structured model card metadata."""

    def __init__(self, engine: CognitiveEngine | None) -> None:
        self._engine = engine

    def is_ready(self) -> bool:
        if self._engine is None:
            return False
        checks = self._engine.readiness_checks()
        return all(checks.values())

    def get_readiness(self) -> ReadinessResponse:
        if self._engine is None:
            checks = {
                "model_loaded": False,
                "hash_verified": False,
                "class_mapping_loaded": False,
                "preprocessing_ready": False,
                "calibration_ready": False,
                "gradcam_layer_verified": False,
            }
            return ReadinessResponse(
                status="not_ready",
                ready=False,
                checks=ReadinessChecks(
                    modelLoaded=False,
                    hashVerified=False,
                    classMappingLoaded=False,
                    preprocessingReady=False,
                    calibrationReady=False,
                    gradcamLayerVerified=False,
                ),
            )

        checks = self._engine.readiness_checks()
        ready = all(checks.values())
        return ReadinessResponse(
            status="ready" if ready else "not_ready",
            ready=ready,
            checks=ReadinessChecks(
                modelLoaded=checks["model_loaded"],
                hashVerified=checks["hash_verified"],
                classMappingLoaded=checks["class_mapping_loaded"],
                preprocessingReady=checks["preprocessing_ready"],
                calibrationReady=checks["calibration_ready"],
                gradcamLayerVerified=checks["gradcam_layer_verified"],
            ),
            device=str(self._engine.device),
            precision=self._engine.precision,
        )

    def get_model_info(self) -> ModelInfoResponse:
        if self._engine is None:
            raise RuntimeError("Model engine is not initialized")

        return ModelInfoResponse(
            projectName=PROJECT_NAME,
            courseTitle=COURSE_TITLE,
            academicUseWarning=ACADEMIC_WARNING_EN,
            clinicallyValidated=False,
            architecture=MODEL_ARCHITECTURE,
            inputShape=list(INPUT_SHAPE),
            inputSpec="RGB 224×224",
            classCount=N_CLASSES,
            classes=list(CLASS_NAMES),
            classMapping=dict(CLASS_TO_INDEX),
            trainingApproach="Transfer Learning + Fine-Tuning",
            modelVersion=MODEL_VERSION,
            preprocessingVersion=PREPROCESSING_VERSION,
            bestStage=BEST_STAGE_DISPLAY,
            bestEpoch=BEST_EPOCH,
            bestValidationMacroF1=BEST_VALIDATION_MACRO_F1,
            checkpointHash=self._engine.bundle.checkpoint_hash,
            precision=REFERENCE_PRECISION,
            device=str(self._engine.device),
            calibrationMethod="Temperature Scaling",
            calibrationTemperature=float(
                self._engine.calibration.temperature or 0.9135
            ),
            gradcamTargetLayer=GRADCAM_TARGET_LAYER,
            reviewThresholds=ReviewThresholdsInfo(
                confidenceThreshold=self._engine.confidence_threshold,
                entropyThreshold=self._engine.entropy_threshold,
                rule=(
                    "review_required = confidence < confidence_threshold "
                    "OR normalized_entropy > entropy_threshold"
                ),
                experimentalNotice=(
                    "Experimental academic engineering policy derived on validation split only; "
                    "not a clinical referral rule."
                ),
            ),
            confidenceThreshold=self._engine.confidence_threshold,
            entropyThreshold=self._engine.entropy_threshold,
            knownLimitation=KNOWN_LIMITATION,
            internalTestAccuracy=INTERNAL_TEST_ACCURACY,
            internalTestFraction=f"{INTERNAL_TEST_CORRECT}/{INTERNAL_TEST_TOTAL}",
            internalEvaluationPrecision=REFERENCE_PRECISION,
            externalIdridAccuracyApprox=round(EXTERNAL_IDRID_ACCURACY, 2),
            internalTestMetric=SplitMetricSummary(
                split=INTERNAL_TEST_SPLIT_LABEL,
                accuracy=INTERNAL_TEST_ACCURACY,
                correct=INTERNAL_TEST_CORRECT,
                total=INTERNAL_TEST_TOTAL,
                precision=REFERENCE_PRECISION,
                note="Authoritative float32 evaluation on frozen internal test split (521 images).",
            ),
            externalIdridMetric=SplitMetricSummary(
                split=EXTERNAL_TEST_SPLIT_LABEL,
                accuracy=EXTERNAL_IDRID_ACCURACY,
                correct=EXTERNAL_IDRID_CORRECT,
                total=EXTERNAL_IDRID_TOTAL,
                precision=REFERENCE_PRECISION,
                note="External IDRiD evaluation demonstrating substantial domain shift (~45%).",
            ),
        )
