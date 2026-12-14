"""Authoritative RetinaCog Phase 06 constants.

All model, calibration, policy, and evaluation constants are anchored to the
verified Phase 02-05 artifacts and repository preflight reconciliation.
"""

from __future__ import annotations

API_VERSION = "0.6.0"
SERVICE_NAME = "retinacog-api"
PROJECT_NAME = "RetinaCog"
COURSE_TITLE = "AI315 — Computational Cognitive Science"

MODEL_ARCHITECTURE = "EfficientNet-B0"
MODEL_ARCHITECTURE_TORCH = "efficientnet_b0"
MODEL_VERSION = "retinacog-efficientnet-b0-stageB-ep19"
PREPROCESSING_VERSION = "phase02-eval-v1"

EXPECTED_CHECKPOINT_FILENAME = "best_model.pth"
EXPECTED_CHECKPOINT_FORMAT_VERSION = "retinacog-phase03-1"
EXPECTED_CHECKPOINT_STAGE = "stage_b_fine_tuning"
BEST_STAGE_DISPLAY = "Stage B"
BEST_EPOCH = 19
EXPECTED_CHECKPOINT_SIZE_BYTES = 41_720_277
EXPECTED_CHECKPOINT_SHA256 = (
    "fb31649387dcaf56cad9d8a9f007febcc786e24a299d8714fd3e78ae680cce0a"
)

INPUT_SHAPE: tuple[int, int, int] = (3, 224, 224)
IMG_SIZE = 224
N_CLASSES = 5
DROPOUT = 0.2
GRADCAM_TARGET_LAYER = "features[-1]"
REFERENCE_PRECISION = "float32"

IMAGENET_MEAN: tuple[float, float, float] = (0.485, 0.456, 0.406)
IMAGENET_STD: tuple[float, float, float] = (0.229, 0.224, 0.225)
FOV_THRESHOLD = 7
FOV_CROP_MIN_BORDER_FRAC = 0.04
GRADCAM_OVERLAY_ALPHA = 0.45
ENTROPY_EPS = 1e-12

DEFAULT_TEMPERATURE = 0.9135
DEFAULT_CONFIDENCE_THRESHOLD = 0.40
DEFAULT_ENTROPY_THRESHOLD = 0.45

CLASS_NAMES: tuple[str, ...] = (
    "No_DR",
    "Mild",
    "Moderate",
    "Severe",
    "Proliferate_DR",
)
CLASS_TO_INDEX: dict[str, int] = {name: idx for idx, name in enumerate(CLASS_NAMES)}

CLASS_DISPLAY_NAMES_AR: dict[str, str] = {
    "No_DR": "لا توجد مؤشرات ظاهرة لاعتلال الشبكية السكري",
    "Mild": "اعتلال شبكية سكري خفيف",
    "Moderate": "اعتلال شبكية سكري متوسط",
    "Severe": "اعتلال شبكية سكري شديد",
    "Proliferate_DR": "اعتلال شبكية سكري تكاثري",
}

# Verified evaluation metrics (Phase 04/05 + repository preflight reconciliation)
BEST_VALIDATION_MACRO_F1 = 0.5725
INTERNAL_TEST_ACCURACY = 0.7678
INTERNAL_TEST_CORRECT = 400
INTERNAL_TEST_TOTAL = 521
INTERNAL_TEST_SPLIT_LABEL = "internal_test"
EXTERNAL_IDRID_ACCURACY = 0.4535
EXTERNAL_IDRID_CORRECT = 234
EXTERNAL_IDRID_TOTAL = 516
EXTERNAL_TEST_SPLIT_LABEL = "external_test_idrid"
KNOWN_LIMITATION = "Domain Shift"

ACADEMIC_WARNING_AR = (
    "نظام RetinaCog أكاديمي وتجريبي ضمن مقرر AI315 فقط؛ غير معتمد سريريًا ولا يقدّم "
    "تشخيصًا طبيًا أو بديلًا عن الفحص الإكلينيكي لدى اختصاصي طب العيون."
)
ACADEMIC_WARNING_EN = (
    "RetinaCog is an experimental academic system for AI315 only. It is not clinically "
    "validated, does not provide medical diagnosis, and does not replace an ophthalmologist."
)
GRADCAM_EXPLANATION_NOTE_AR = (
    "توضح Grad-CAM المناطق التي أثرت في قرار النموذج، ولا تمثل تحديدًا مؤكدًا للآفات."
)

# Review policy reason codes
REASON_LOW_CONFIDENCE = "LOW_CONFIDENCE"
REASON_HIGH_ENTROPY = "HIGH_ENTROPY"
REASON_LOW_CONFIDENCE_AND_HIGH_ENTROPY = "LOW_CONFIDENCE_AND_HIGH_ENTROPY"
REASON_EXPLANATION_UNAVAILABLE = "EXPLANATION_UNAVAILABLE"
REASON_INPUT_COMPATIBILITY_UNVERIFIED = "INPUT_COMPATIBILITY_UNVERIFIED"
REASON_ANALYSIS_FAILURE = "ANALYSIS_FAILURE"
STATUS_NO_REVIEW_FLAG = "NO_REVIEW_FLAG"

# Structured API error codes
ERROR_INVALID_IMAGE = "INVALID_IMAGE"
ERROR_UNSUPPORTED_MEDIA_TYPE = "UNSUPPORTED_MEDIA_TYPE"
ERROR_FILE_TOO_LARGE = "FILE_TOO_LARGE"
ERROR_EMPTY_FILE = "EMPTY_FILE"
ERROR_MODEL_NOT_READY = "MODEL_NOT_READY"
ERROR_MODEL_INFERENCE_FAILED = "MODEL_INFERENCE_FAILED"
ERROR_EXPLANATION_FAILED = "EXPLANATION_FAILED"
ERROR_INVALID_TARGET_CLASS = "INVALID_TARGET_CLASS"
ERROR_SERVICE_UNAVAILABLE = "SERVICE_UNAVAILABLE"
ERROR_INTERNAL_ERROR = "INTERNAL_ERROR"
