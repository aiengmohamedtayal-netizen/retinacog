"""Confidence and normalized predictive entropy calculations from Phase 05."""

from __future__ import annotations

import math

import numpy as np

from ..core.constants import ENTROPY_EPS, N_CLASSES


def confidence(probabilities: np.ndarray | list[float]) -> float:
    """Top-class calibrated probability in [0, 1]."""
    values = np.asarray(probabilities, dtype=np.float64).ravel()
    if values.size == 0:
        raise ValueError("empty probability vector")
    return float(np.clip(np.max(values), 0.0, 1.0))


def entropy(probabilities: np.ndarray | list[float]) -> float:
    """Unnormalized Shannon entropy in nats."""
    values = np.asarray(probabilities, dtype=np.float64).ravel()
    return float(-np.sum(values * np.log(values + ENTROPY_EPS)))


def normalized_entropy(
    probabilities: np.ndarray | list[float],
    n_classes: int = N_CLASSES,
) -> float:
    """H(p) / log(K) clipped to [0, 1]."""
    if n_classes < 2:
        raise ValueError("normalized entropy requires at least two classes")
    values = np.asarray(probabilities, dtype=np.float64).ravel()
    if values.size != n_classes:
        raise ValueError(f"expected {n_classes} probabilities, got {values.size}")
    raw_entropy = entropy(values)
    norm = raw_entropy / math.log(n_classes)
    return float(np.clip(norm, 0.0, 1.0))


def summarize_uncertainty(
    probabilities: np.ndarray | list[float],
    n_classes: int = N_CLASSES,
) -> dict[str, object]:
    values = np.asarray(probabilities, dtype=np.float64).ravel()
    predicted_index = int(np.argmax(values))
    return {
        "predicted_index": predicted_index,
        "confidence": confidence(values),
        "entropy_nats": entropy(values),
        "normalized_entropy": normalized_entropy(values, n_classes=n_classes),
        "probabilities": values.tolist(),
    }
