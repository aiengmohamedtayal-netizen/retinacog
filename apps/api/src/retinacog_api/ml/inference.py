"""Device selection and frozen float32 inference runner."""

from __future__ import annotations

import numpy as np
import torch
import torch.nn as nn

from ..core.constants import IMG_SIZE


class InferenceError(RuntimeError):
    """Raised when model forward pass or tensor validation fails."""


def resolve_device(preference: str = "auto") -> torch.device:
    """Resolve PyTorch device; explicit cuda fails rather than downgrading silently."""
    normalized = preference.strip().lower()
    if normalized == "cuda":
        if not torch.cuda.is_available():
            raise RuntimeError("RETINACOG_DEVICE=cuda was requested, but CUDA is not available")
        return torch.device("cuda")
    if normalized == "cpu":
        return torch.device("cpu")
    if normalized == "auto":
        return torch.device("cuda" if torch.cuda.is_available() else "cpu")
    raise ValueError(f"Unsupported device preference: {preference!r}")


def run_frozen_inference(
    model: nn.Module,
    batch: torch.Tensor,
    device: torch.device,
) -> np.ndarray:
    """Run deterministic float32 forward pass under torch.inference_mode()."""
    if batch.ndim == 3:
        batch = batch.unsqueeze(0)
    if tuple(batch.shape[1:]) != (3, IMG_SIZE, IMG_SIZE):
        raise InferenceError(
            f"Expected input tensor [B, 3, {IMG_SIZE}, {IMG_SIZE}], got {tuple(batch.shape)}"
        )

    model.eval()
    try:
        with torch.inference_mode():
            logits = model(batch.to(device=device, dtype=torch.float32))
            logits_cpu = logits.detach().to(device="cpu", dtype=torch.float32).numpy()
    except Exception as exc:  # pragma: no cover - defensive runtime boundary
        raise InferenceError(f"Forward inference pass failed: {exc}") from exc

    if not np.isfinite(logits_cpu).all():
        raise InferenceError("Model produced non-finite logits")
    return logits_cpu
