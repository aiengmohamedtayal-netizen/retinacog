"""Unit tests for checkpoint, Phase 02 preprocessing, calibration, policy, Grad-CAM, and images."""

from __future__ import annotations

import importlib.util
import io
import math
import sys
from pathlib import Path

import numpy as np
import pytest
import torch
from PIL import Image
from tests.fixtures.image_builders import make_jpeg_bytes, make_synthetic_fundus_pil

from retinacog_api.core.constants import (
    BEST_EPOCH,
    CLASS_NAMES,
    CLASS_TO_INDEX,
    DEFAULT_CONFIDENCE_THRESHOLD,
    DEFAULT_ENTROPY_THRESHOLD,
    DEFAULT_TEMPERATURE,
    EXPECTED_CHECKPOINT_FORMAT_VERSION,
    EXPECTED_CHECKPOINT_STAGE,
    MODEL_ARCHITECTURE_TORCH,
    N_CLASSES,
    REASON_EXPLANATION_UNAVAILABLE,
    REASON_HIGH_ENTROPY,
    REASON_LOW_CONFIDENCE,
    REASON_LOW_CONFIDENCE_AND_HIGH_ENTROPY,
    STATUS_NO_REVIEW_FLAG,
)
from retinacog_api.ml.calibration import TemperatureCalibration, softmax
from retinacog_api.ml.gradcam import GradCAM, safe_normalize
from retinacog_api.ml.model import (
    CheckpointValidationError,
    build_efficientnet_b0,
    verify_checkpoint_metadata,
)
from retinacog_api.ml.preprocessing import (
    eval_transforms,
    preprocess_image,
    preprocess_pil_to_tensor,
)
from retinacog_api.ml.review_policy import evaluate_review_policy
from retinacog_api.ml.uncertainty import confidence, normalized_entropy
from retinacog_api.services.image_service import ImageService, ImageUploadError

PHASE02_SRC_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/"
    "652613c7-7d14-467e-b1fc-575fe12b2714/scratch/drive_artifacts/repo_ready/src/phase02"
)


def _valid_checkpoint_dict() -> dict[str, object]:
    model = build_efficientnet_b0()
    return {
        "format_version": EXPECTED_CHECKPOINT_FORMAT_VERSION,
        "checkpoint_kind": "trained",
        "is_smoke_test": False,
        "stage": EXPECTED_CHECKPOINT_STAGE,
        "epoch": BEST_EPOCH,
        "class_names": list(CLASS_NAMES),
        "model_config": {
            "name": MODEL_ARCHITECTURE_TORCH,
            "num_classes": N_CLASSES,
            "input_size": [3, 224, 224],
        },
        "class_mapping": {
            "class_to_index": dict(CLASS_TO_INDEX),
            "index_to_class": {str(i): name for i, name in enumerate(CLASS_NAMES)},
            "n_classes": N_CLASSES,
        },
        "model_state_dict": model.state_dict(),
    }


def test_checkpoint_metadata_validation() -> None:
    valid = _valid_checkpoint_dict()
    meta, state = verify_checkpoint_metadata(valid)
    assert meta["epoch"] == BEST_EPOCH
    assert len(state) > 0

    bad_smoke = _valid_checkpoint_dict()
    bad_smoke["is_smoke_test"] = True
    with pytest.raises(CheckpointValidationError):
        verify_checkpoint_metadata(bad_smoke)

    bad_stage = _valid_checkpoint_dict()
    bad_stage["stage"] = "stage_a"
    with pytest.raises(CheckpointValidationError):
        verify_checkpoint_metadata(bad_stage)

    bad_classes = _valid_checkpoint_dict()
    bad_classes["class_names"] = ["No_DR", "Mild"]
    with pytest.raises(CheckpointValidationError):
        verify_checkpoint_metadata(bad_classes)


def test_preprocessing_shape_determinism_and_phase02_regression() -> None:
    img = make_synthetic_fundus_pil(width=420, height=280, with_black_borders=True)
    t1, info1 = preprocess_pil_to_tensor(img)
    t2, info2 = preprocess_pil_to_tensor(img)

    assert t1.shape == (1, 3, 224, 224)
    assert t1.dtype == torch.float32
    assert torch.equal(t1, t2)
    assert info1 == info2
    assert info1.cropped is True

    # Regression parity check against authoritative Phase 02 source when present
    if PHASE02_SRC_DIR.is_dir():
        sys.path.insert(0, str(PHASE02_SRC_DIR))
        try:
            spec_data = importlib.util.spec_from_file_location(
                "auth_retinacog_data", PHASE02_SRC_DIR / "retinacog_data.py"
            )
            spec_torch = importlib.util.spec_from_file_location(
                "auth_retinacog_torch", PHASE02_SRC_DIR / "retinacog_torch.py"
            )
            assert spec_data and spec_data.loader and spec_torch and spec_torch.loader
            mod_data = importlib.util.module_from_spec(spec_data)
            sys.modules["auth_retinacog_data"] = mod_data
            spec_data.loader.exec_module(mod_data)

            mod_torch = importlib.util.module_from_spec(spec_torch)
            spec_torch.loader.exec_module(mod_torch)

            auth_pil, auth_info = mod_data.preprocess_image(img)
            backend_pil, _ = preprocess_image(img)
            assert list(auth_pil.getdata()) == list(backend_pil.getdata())
            assert auth_info.fov_bbox == info1.fov_bbox

            auth_tensor = mod_torch.eval_transforms()(auth_pil).unsqueeze(0)
            backend_tensor = eval_transforms()(backend_pil).unsqueeze(0)
            assert torch.allclose(auth_tensor, backend_tensor, atol=1e-6)
        finally:
            if str(PHASE02_SRC_DIR) in sys.path:
                sys.path.remove(str(PHASE02_SRC_DIR))


def test_calibration_and_uncertainty() -> None:
    logits = np.array([1.2, 0.4, -0.2, -0.8, -1.5], dtype=np.float64)
    raw = softmax(logits)
    cal = TemperatureCalibration(DEFAULT_TEMPERATURE)
    cal_probs = cal.calibrate_probabilities(logits)

    assert cal.applied is True
    assert raw.shape == (5,)
    assert cal_probs.shape == (5,)
    assert np.isclose(np.sum(raw), 1.0)
    assert np.isclose(np.sum(cal_probs), 1.0)
    # T = 0.9135 < 1.0 sharpens probabilities relative to raw softmax
    assert float(np.max(cal_probs)) > float(np.max(raw))

    conf = confidence(cal_probs)
    ent = normalized_entropy(cal_probs)
    assert 0.0 <= conf <= 1.0
    assert 0.0 <= ent <= 1.0

    uniform = np.full((5,), 0.2)
    assert normalized_entropy(uniform) == pytest.approx(1.0, abs=1e-6)

    one_hot = np.array([1.0, 0.0, 0.0, 0.0, 0.0])
    assert confidence(one_hot) == pytest.approx(1.0)
    assert normalized_entropy(one_hot) == pytest.approx(0.0, abs=1e-6)


def test_review_policy_rules_and_non_clinical_labels() -> None:
    d_low_conf = evaluate_review_policy(
        confidence_value=0.39,
        normalized_entropy_value=0.20,
        confidence_threshold=DEFAULT_CONFIDENCE_THRESHOLD,
        entropy_threshold=DEFAULT_ENTROPY_THRESHOLD,
    )
    assert d_low_conf.review_required is True
    assert d_low_conf.review_reasons == [REASON_LOW_CONFIDENCE]

    d_high_ent = evaluate_review_policy(
        confidence_value=0.60,
        normalized_entropy_value=0.46,
        confidence_threshold=DEFAULT_CONFIDENCE_THRESHOLD,
        entropy_threshold=DEFAULT_ENTROPY_THRESHOLD,
    )
    assert d_high_ent.review_required is True
    assert d_high_ent.review_reasons == [REASON_HIGH_ENTROPY]

    d_both = evaluate_review_policy(
        confidence_value=0.30,
        normalized_entropy_value=0.80,
        confidence_threshold=DEFAULT_CONFIDENCE_THRESHOLD,
        entropy_threshold=DEFAULT_ENTROPY_THRESHOLD,
    )
    assert d_both.review_required is True
    assert d_both.review_reasons == [REASON_LOW_CONFIDENCE_AND_HIGH_ENTROPY]

    d_no_cam = evaluate_review_policy(
        confidence_value=0.90,
        normalized_entropy_value=0.10,
        confidence_threshold=DEFAULT_CONFIDENCE_THRESHOLD,
        entropy_threshold=DEFAULT_ENTROPY_THRESHOLD,
        explanation_available=False,
    )
    assert d_no_cam.review_required is True
    assert d_no_cam.review_reasons == [REASON_EXPLANATION_UNAVAILABLE]

    d_pass = evaluate_review_policy(
        confidence_value=0.88,
        normalized_entropy_value=0.15,
        confidence_threshold=DEFAULT_CONFIDENCE_THRESHOLD,
        entropy_threshold=DEFAULT_ENTROPY_THRESHOLD,
        explanation_available=True,
    )
    assert d_pass.review_required is False
    assert d_pass.review_reasons == []
    assert d_pass.review_status == STATUS_NO_REVIEW_FLAG
    assert d_pass.review_status not in {"SAFE", "HEALTHY", "DIAGNOSIS_CONFIRMED"}


def test_gradcam_safe_normalize_hook_cleanup_and_frozen_weights() -> None:
    zeros, degenerate = safe_normalize(np.zeros((8, 8), dtype=np.float64))
    assert degenerate is True
    assert np.all(zeros == 0.0)

    nan_arr, degenerate_nan = safe_normalize(np.array([[math.nan, 1.0], [2.0, 3.0]]))
    assert degenerate_nan is True
    assert np.all(nan_arr == 0.0)

    model = build_efficientnet_b0()
    model.eval()
    for p in model.parameters():
        p.requires_grad_(False)
    before_weights = [p.detach().clone() for p in model.parameters()]

    tensor = torch.randn(1, 3, 224, 224)
    with GradCAM(model) as cam:
        out = cam.generate(tensor, target_class=0, image_size=(224, 224))
        assert out["cam"].shape == (224, 224)
        assert float(np.min(out["cam"])) >= 0.0
        assert float(np.max(out["cam"])) <= 1.0
        assert out["layer_name"] == "features[-1]"

    # All forward hooks must be removed after exiting context manager
    assert len(model.features[-1]._forward_hooks) == 0
    for before, after in zip(before_weights, model.parameters(), strict=True):
        assert torch.equal(before, after)
        assert after.grad is None


def test_image_service_validation_exif_stripping_and_errors() -> None:
    svc = ImageService(max_upload_bytes=1024 * 1024, display_max_side=320)

    # EXIF orientation=6 swaps 360x240 -> 240x360 and strips EXIF
    jpeg_with_exif = make_jpeg_bytes(width=360, height=240, with_exif_orientation=6)
    decoded = svc.decode_verified_bytes(
        blob=jpeg_with_exif,
        content_type="image/jpeg",
        suffix=".jpg",
    )
    assert decoded.display_image.size == (213, 320) or decoded.display_image.height == 320
    out_buf = io.BytesIO()
    decoded.display_image.save(out_buf, format="PNG")
    reopened = Image.open(io.BytesIO(out_buf.getvalue()))
    assert len(reopened.getexif()) == 0

    # MIME mismatch (JPEG bytes claiming image/png)
    with pytest.raises(ImageUploadError) as exc_mime:
        svc.decode_verified_bytes(blob=jpeg_with_exif, content_type="image/png", suffix=".png")
    assert exc_mime.value.code == "INVALID_IMAGE"

    # Corrupted bytes
    with pytest.raises(ImageUploadError) as exc_bad:
        svc.decode_verified_bytes(blob=b"not-an-image", content_type="image/jpeg", suffix=".jpg")
    assert exc_bad.value.code == "INVALID_IMAGE"
