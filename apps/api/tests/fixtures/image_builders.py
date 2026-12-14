"""Synthetic image, EXIF, and checkpoint helpers for unit/integration tests."""

from __future__ import annotations

import hashlib
import io
from pathlib import Path
from typing import Any

import numpy as np
import torch
from PIL import Image, ImageDraw

from retinacog_api.core.constants import (
    BEST_EPOCH,
    CLASS_NAMES,
    CLASS_TO_INDEX,
    EXPECTED_CHECKPOINT_FORMAT_VERSION,
    EXPECTED_CHECKPOINT_STAGE,
    MODEL_ARCHITECTURE_TORCH,
    N_CLASSES,
)
from retinacog_api.ml.model import build_efficientnet_b0


def make_synthetic_fundus_pil(
    width: int = 360,
    height: int = 300,
    *,
    with_black_borders: bool = True,
) -> Image.Image:
    """Create a deterministic synthetic retinal-like RGB image (no patient data)."""
    arr = np.zeros((height, width, 3), dtype=np.uint8)
    img = Image.fromarray(arr)
    draw = ImageDraw.Draw(img)

    pad_x = int(width * 0.14) if with_black_borders else 0
    pad_y = int(height * 0.10) if with_black_borders else 0
    draw.ellipse(
        [pad_x, pad_y, width - pad_x - 1, height - pad_y - 1],
        fill=(182, 92, 54),
    )
    cx, cy = width // 2, height // 2
    draw.ellipse([cx - 24, cy - 24, cx + 24, cy + 24], fill=(235, 195, 125))
    draw.line([cx - 50, cy - 10, cx + 60, cy + 20], fill=(120, 30, 20), width=3)
    draw.line([cx - 35, cy + 40, cx + 45, cy - 45], fill=(115, 28, 18), width=2)
    return img


def make_jpeg_bytes(
    *,
    width: int = 360,
    height: int = 300,
    with_exif_orientation: int | None = None,
) -> bytes:
    img = make_synthetic_fundus_pil(width=width, height=height)
    buf = io.BytesIO()
    if with_exif_orientation is not None:
        exif = Image.Exif()
        exif[0x0112] = with_exif_orientation
        exif[0x010E] = "Synthetic Camera Test Metadata"
        img.save(buf, format="JPEG", quality=92, exif=exif.tobytes())
    else:
        img.save(buf, format="JPEG", quality=92)
    return buf.getvalue()


def make_png_bytes(*, width: int = 320, height: int = 320) -> bytes:
    img = make_synthetic_fundus_pil(width=width, height=height)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def create_synthetic_checkpoint(target_path: Path) -> tuple[Path, int, str]:
    """Write a valid synthetic RetinaCog checkpoint file for isolated startup/artifact tests."""
    torch.manual_seed(42)
    model = build_efficientnet_b0()
    payload: dict[str, Any] = {
        "format_version": EXPECTED_CHECKPOINT_FORMAT_VERSION,
        "checkpoint_kind": "trained",
        "is_smoke_test": False,
        "architecture": MODEL_ARCHITECTURE_TORCH,
        "stage": EXPECTED_CHECKPOINT_STAGE,
        "epoch": BEST_EPOCH,
        "best_metric": 0.5725,
        "class_names": list(CLASS_NAMES),
        "model_config": {
            "name": MODEL_ARCHITECTURE_TORCH,
            "num_classes": N_CLASSES,
            "input_size": [3, 224, 224],
        },
        "class_mapping": {
            "n_classes": N_CLASSES,
            "class_to_index": dict(CLASS_TO_INDEX),
            "index_to_class": {str(i): name for i, name in enumerate(CLASS_NAMES)},
        },
        "model_state_dict": model.state_dict(),
    }
    target_path.parent.mkdir(parents=True, exist_ok=True)
    torch.save(payload, target_path)
    raw = target_path.read_bytes()
    return target_path, len(raw), hashlib.sha256(raw).hexdigest()
