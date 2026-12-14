"""EfficientNet-B0 architecture builder and verified checkpoint loader."""

from __future__ import annotations

import pickle
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import torch
import torch.nn as nn
from torchvision.models import efficientnet_b0

from ..core.constants import (
    BEST_EPOCH,
    CLASS_NAMES,
    CLASS_TO_INDEX,
    DROPOUT,
    EXPECTED_CHECKPOINT_FORMAT_VERSION,
    EXPECTED_CHECKPOINT_STAGE,
    INPUT_SHAPE,
    MODEL_ARCHITECTURE_TORCH,
    N_CLASSES,
)
from ..core.logging import get_logger
from ..utils.hashing import sha256_file

logger = get_logger("retinacog_api.ml.model")


class CheckpointValidationError(RuntimeError):
    """Raised when the checkpoint is missing, unverified, malformed, or mismatched."""


@dataclass(frozen=True)
class LoadedModelBundle:
    """Verified frozen EfficientNet-B0 model plus audited checkpoint metadata."""

    model: nn.Module
    checkpoint_hash: str
    checkpoint_size_bytes: int
    stage: str
    epoch: int
    best_metric: float | None
    architecture: str
    class_names: tuple[str, ...]
    manifest_hash: str | None
    load_mode: str


def build_efficientnet_b0(
    num_classes: int = N_CLASSES,
    dropout: float = DROPOUT,
) -> nn.Module:
    """Build EfficientNet-B0 in code without downloading ImageNet weights."""
    model = efficientnet_b0(weights=None)
    classifier = getattr(model, "classifier", None)
    if classifier is None:
        raise CheckpointValidationError("EfficientNet-B0 model has no classifier attribute")
    in_features = int(classifier[-1].in_features)
    model.classifier = nn.Sequential(
        nn.Dropout(p=dropout),
        nn.Linear(in_features, num_classes),
    )
    return model


def extract_class_mapping(payload: dict[str, Any]) -> dict[str, Any]:
    raw = payload.get("class_mapping")
    if raw is None:
        raw = payload.get("class_to_index")
    raw = raw or {}
    if isinstance(raw, dict) and "class_to_index" in raw:
        class_to_index = dict(raw.get("class_to_index") or {})
        index_to_class = dict(raw.get("index_to_class") or {})
        n_classes = raw.get("n_classes")
    else:
        class_to_index = dict(raw)
        index_to_class = {str(index): name for name, index in class_to_index.items()}
        n_classes = len(class_to_index) or None
    return {
        "class_to_index": class_to_index,
        "index_to_class": index_to_class,
        "n_classes": n_classes,
    }


def verify_checkpoint_metadata(payload: Any) -> tuple[dict[str, Any], dict[str, torch.Tensor]]:
    """Validate format version, architecture, class mapping, stage, and epoch."""
    if not isinstance(payload, dict):
        raise CheckpointValidationError("Checkpoint payload must be a dictionary")

    if payload.get("format_version") != EXPECTED_CHECKPOINT_FORMAT_VERSION:
        raise CheckpointValidationError(
            f"Unexpected checkpoint format_version: {payload.get('format_version')!r}"
        )

    if payload.get("checkpoint_kind") != "trained" or payload.get("is_smoke_test"):
        raise CheckpointValidationError("Refusing non-trained or smoke-test checkpoint")

    stage = str(payload.get("stage") or "")
    if stage != EXPECTED_CHECKPOINT_STAGE:
        raise CheckpointValidationError(
            f"Unexpected checkpoint stage {stage!r}; expected {EXPECTED_CHECKPOINT_STAGE!r}"
        )

    epoch_raw = payload.get("epoch")
    if epoch_raw is None or int(epoch_raw) != BEST_EPOCH:
        raise CheckpointValidationError(
            f"Unexpected checkpoint epoch {epoch_raw!r}; expected {BEST_EPOCH}"
        )

    model_cfg = payload.get("model_config") or {}
    arch_name = str(model_cfg.get("name") or MODEL_ARCHITECTURE_TORCH)
    if arch_name != MODEL_ARCHITECTURE_TORCH:
        raise CheckpointValidationError(f"Unsupported checkpoint architecture: {arch_name!r}")

    cfg_classes = model_cfg.get("num_classes")
    if cfg_classes is not None and int(cfg_classes) != N_CLASSES:
        raise CheckpointValidationError(
            f"Checkpoint declares {cfg_classes} classes, expected {N_CLASSES}"
        )

    cfg_input = model_cfg.get("input_size")
    if cfg_input is not None and tuple(int(v) for v in cfg_input) != INPUT_SHAPE:
        raise CheckpointValidationError(
            f"Unexpected input_size {cfg_input!r}; expected {INPUT_SHAPE}"
        )

    class_names = tuple(payload.get("class_names") or ())
    if class_names != CLASS_NAMES:
        raise CheckpointValidationError(
            f"Checkpoint class_names {class_names!r} != {CLASS_NAMES!r}"
        )

    mapping = extract_class_mapping(payload)
    if dict(mapping.get("class_to_index") or {}) != CLASS_TO_INDEX:
        raise CheckpointValidationError("Checkpoint class_mapping does not match canonical mapping")

    state_dict = payload.get("model_state_dict") or payload.get("state_dict")
    if not isinstance(state_dict, dict) or not state_dict:
        raise CheckpointValidationError("Checkpoint is missing model_state_dict")

    return payload, state_dict


def _load_trusted_payload(path: Path) -> tuple[dict[str, Any], str]:
    """Attempt weights_only=True first; fall back after SHA-256 verification."""
    try:
        payload = torch.load(path, map_location="cpu", weights_only=True)
        return payload, "weights_only"
    except (pickle.UnpicklingError, RuntimeError, TypeError) as exc:
        # Phase 03/04 checkpoints include rng_state/numpy metadata alongside weights.
        if "Weights only load failed" not in str(exc) and not isinstance(
            exc, pickle.UnpicklingError
        ):
            raise CheckpointValidationError(f"Unable to read verified checkpoint: {exc}") from exc
        logger.info(
            "Checkpoint contains non-tensor metadata; loading verified archive weights_only=False"
        )
        payload = torch.load(path, map_location="cpu", weights_only=False)
        return payload, "hash_verified_archive"


def load_verified_checkpoint(
    checkpoint_path: str | Path,
    *,
    expected_sha256: str,
    expected_size_bytes: int,
    device: torch.device,
) -> LoadedModelBundle:
    """Verify file size & SHA-256, validate metadata, build EfficientNet-B0, and freeze weights."""
    path = Path(checkpoint_path)
    if not path.is_file():
        raise CheckpointValidationError(
            f"Model checkpoint not found at configured path: {path.name}"
        )

    actual_size = path.stat().st_size
    if actual_size != expected_size_bytes:
        raise CheckpointValidationError(
            f"Checkpoint size mismatch: got {actual_size} bytes, "
            f"expected {expected_size_bytes} bytes"
        )

    actual_sha256 = sha256_file(path)
    if actual_sha256.lower() != expected_sha256.lower():
        raise CheckpointValidationError("Checkpoint SHA-256 verification failed")

    payload, load_mode = _load_trusted_payload(path)
    verified_payload, state_dict = verify_checkpoint_metadata(payload)

    dropout = float((verified_payload.get("model_config") or {}).get("dropout", DROPOUT))
    model = build_efficientnet_b0(num_classes=N_CLASSES, dropout=dropout)
    model.load_state_dict(state_dict, strict=True)
    model.to(device=device, dtype=torch.float32)
    model.eval()
    for param in model.parameters():
        param.requires_grad_(False)

    best_metric_raw = verified_payload.get("best_metric")
    best_metric = float(best_metric_raw) if best_metric_raw is not None else None

    return LoadedModelBundle(
        model=model,
        checkpoint_hash=actual_sha256,
        checkpoint_size_bytes=actual_size,
        stage=str(verified_payload["stage"]),
        epoch=int(verified_payload["epoch"]),
        best_metric=best_metric,
        architecture=MODEL_ARCHITECTURE_TORCH,
        class_names=CLASS_NAMES,
        manifest_hash=verified_payload.get("manifest_hash"),
        load_mode=load_mode,
    )
