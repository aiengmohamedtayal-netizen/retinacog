"""Thread-safe CognitiveEngine orchestrating inference, calibration, policy, and Grad-CAM."""

from __future__ import annotations

import threading
from dataclasses import dataclass
from typing import Any

import numpy as np
import torch
from PIL import Image

from ..core.constants import (
    CLASS_DISPLAY_NAMES_AR,
    CLASS_NAMES,
    GRADCAM_EXPLANATION_NOTE_AR,
    GRADCAM_TARGET_LAYER,
    MODEL_VERSION,
    N_CLASSES,
    PREPROCESSING_VERSION,
    REFERENCE_PRECISION,
)
from ..core.logging import get_logger
from .calibration import TemperatureCalibration, softmax
from .gradcam import GradCAM, GradCAMError, heatmap_rgb, overlay_rgb, resolve_target_layer
from .inference import run_frozen_inference
from .model import LoadedModelBundle
from .preprocessing import eval_transforms, preprocess_pil_to_tensor
from .review_policy import evaluate_review_policy
from .uncertainty import summarize_uncertainty

logger = get_logger("retinacog_api.ml.engine")


class InvalidTargetClassError(ValueError):
    """Raised when an explicit gradcam_target_class is outside 0..4."""


@dataclass(frozen=True)
class EngineOutput:
    predicted_class_index: int
    predicted_class_name: str
    predicted_class_display_name: str
    logits: list[float]
    raw_probabilities: list[float]
    calibrated_probabilities: list[float]
    calibration_applied: bool
    calibration_status: str
    calibration_temperature: float | None
    confidence: float
    normalized_entropy: float
    review_required: bool
    review_reasons: list[str]
    review_status: str
    confidence_threshold: float
    entropy_threshold: float
    gradcam_target_class: int
    gradcam_target_layer: str
    explanation_available: bool
    heatmap_image: Image.Image | None
    overlay_image: Image.Image | None
    warnings: list[str]
    model_version: str
    checkpoint_hash: str
    preprocessing_version: str
    device: str
    precision: str


class CognitiveEngine:
    """Stateless-per-request ML orchestrator backed by a frozen EfficientNet-B0 bundle."""

    def __init__(
        self,
        *,
        model_bundle: LoadedModelBundle,
        device: torch.device,
        temperature: float,
        confidence_threshold: float,
        entropy_threshold: float,
        gradcam_enabled: bool = True,
    ) -> None:
        self.bundle = model_bundle
        self.model = model_bundle.model
        self.device = device
        self.precision = REFERENCE_PRECISION
        self.transform = eval_transforms()
        self.calibration = TemperatureCalibration(temperature=temperature)
        self.confidence_threshold = float(confidence_threshold)
        self.entropy_threshold = float(entropy_threshold)
        self.gradcam_enabled = bool(gradcam_enabled)
        self._gradcam_lock = threading.Lock()
        self._closed = False

        # Verify target layer up front during startup readiness check
        resolve_target_layer(self.model)

    def close(self) -> None:
        self._closed = True

    def readiness_checks(self) -> dict[str, bool]:
        """Verify all Cognitive Engine components are ready for serving."""
        model_loaded = self.model is not None and not self.model.training
        frozen_ok = all(not p.requires_grad for p in self.model.parameters())
        class_map_ok = self.bundle.class_names == CLASS_NAMES
        calibration_ok = self.calibration.applied
        preprocessing_ok = self.transform is not None
        gradcam_layer_ok = True
        try:
            resolve_target_layer(self.model)
        except GradCAMError:
            gradcam_layer_ok = False
        return {
            "model_loaded": bool(model_loaded and frozen_ok),
            "hash_verified": bool(self.bundle.checkpoint_hash),
            "class_mapping_loaded": bool(class_map_ok),
            "preprocessing_ready": bool(preprocessing_ok),
            "calibration_ready": bool(calibration_ok),
            "gradcam_layer_verified": bool(gradcam_layer_ok),
        }

    def analyze(
        self,
        *,
        pil_image: Image.Image,
        display_image: Image.Image,
        gradcam_target_class: int | None = None,
    ) -> EngineOutput:
        """Execute preprocessing, frozen inference, calibration, policy, and Grad-CAM."""
        if gradcam_target_class is not None and not (0 <= gradcam_target_class < N_CLASSES):
            raise InvalidTargetClassError(
                f"gradcam_target_class must be in 0..{N_CLASSES - 1}, got {gradcam_target_class}"
            )

        tensor, _prep_info = preprocess_pil_to_tensor(pil_image, transform=self.transform)
        logits_np = run_frozen_inference(self.model, tensor, self.device)
        raw_logits = logits_np[0]

        raw_probs = softmax(raw_logits)
        cal_probs = self.calibration.calibrate_probabilities(raw_logits)

        uncertainty = summarize_uncertainty(cal_probs, n_classes=N_CLASSES)
        predicted_idx = int(uncertainty["predicted_index"])
        predicted_name = CLASS_NAMES[predicted_idx]
        predicted_display = CLASS_DISPLAY_NAMES_AR.get(predicted_name, predicted_name)
        confidence_val = float(uncertainty["confidence"])
        entropy_val = float(uncertainty["normalized_entropy"])

        chosen_target = predicted_idx if gradcam_target_class is None else int(gradcam_target_class)
        warnings: list[str] = []

        heatmap_pil: Image.Image | None = None
        overlay_pil: Image.Image | None = None
        explanation_available = False

        if self.gradcam_enabled:
            try:
                with self._gradcam_lock:
                    with GradCAM(self.model, device=self.device) as cam_runner:
                        cam_result: dict[str, Any] = cam_runner.generate(
                            tensor,
                            target_class=chosen_target,
                            image_size=(display_image.height, display_image.width),
                        )
                cam_map = np.asarray(cam_result["cam"], dtype=np.float64)
                heatmap_pil = Image.fromarray(heatmap_rgb(cam_map))
                overlay_pil = Image.fromarray(overlay_rgb(display_image, cam_map))
                explanation_available = True
                if cam_result.get("degenerate_zero_map"):
                    warnings.append(
                        "خريطة Grad-CAM الناتجة لهذه العينة شبه مسطحة؛ يُنصح بمراجعة الصورة الأصلية."
                    )
                else:
                    warnings.append(GRADCAM_EXPLANATION_NOTE_AR)
            except Exception as exc:
                logger.warning(
                    "Grad-CAM explanation unavailable; degrading gracefully",
                    extra={"error_code": "EXPLANATION_UNAVAILABLE"},
                )
                logger.debug("Grad-CAM failure type: %s", type(exc).__name__)
                explanation_available = False
                heatmap_pil = None
                overlay_pil = None
                warnings.append(
                    "تعذّر توليد خريطة التفسير البصري (Grad-CAM) لهذه العينة؛ "
                    "تم الاحتفاظ بالتصنيف ومقاييس عدم اليقين."
                )
        else:
            warnings.append("تم تعطيل توليد خريطة التفسير البصري (Grad-CAM) في إعدادات الخادم.")

        decision = evaluate_review_policy(
            confidence_value=confidence_val,
            normalized_entropy_value=entropy_val,
            confidence_threshold=self.confidence_threshold,
            entropy_threshold=self.entropy_threshold,
            explanation_available=explanation_available,
        )

        return EngineOutput(
            predicted_class_index=predicted_idx,
            predicted_class_name=predicted_name,
            predicted_class_display_name=predicted_display,
            logits=[float(x) for x in raw_logits.tolist()],
            raw_probabilities=[float(x) for x in raw_probs.tolist()],
            calibrated_probabilities=[float(x) for x in cal_probs.tolist()],
            calibration_applied=self.calibration.applied,
            calibration_status=self.calibration.status,
            calibration_temperature=self.calibration.temperature,
            confidence=confidence_val,
            normalized_entropy=entropy_val,
            review_required=decision.review_required,
            review_reasons=decision.review_reasons,
            review_status=decision.review_status,
            confidence_threshold=self.confidence_threshold,
            entropy_threshold=self.entropy_threshold,
            gradcam_target_class=chosen_target,
            gradcam_target_layer=GRADCAM_TARGET_LAYER,
            explanation_available=explanation_available,
            heatmap_image=heatmap_pil,
            overlay_image=overlay_pil,
            warnings=warnings,
            model_version=MODEL_VERSION,
            checkpoint_hash=self.bundle.checkpoint_hash,
            preprocessing_version=PREPROCESSING_VERSION,
            device=str(self.device),
            precision=self.precision,
        )
