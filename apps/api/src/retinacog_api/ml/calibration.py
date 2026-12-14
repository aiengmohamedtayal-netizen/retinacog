"""Temperature-scaling calibration from Phase 05 (T = 0.9135)."""

from __future__ import annotations

import math
from typing import Any

import numpy as np


def softmax(logits: np.ndarray | list[float]) -> np.ndarray:
    """Numerically stable softmax over the last axis."""
    values = np.asarray(logits, dtype=np.float64)
    if values.size == 0:
        return values
    shifted = values - np.max(values, axis=-1, keepdims=True)
    exponentiated = np.exp(shifted)
    return exponentiated / np.sum(exponentiated, axis=-1, keepdims=True)


def validate_temperature(temperature: Any) -> dict[str, Any]:
    """Accept finite positive scalar temperatures only."""
    try:
        value = float(temperature)
    except (TypeError, ValueError):
        return {"valid": False, "reason": "not_a_number", "temperature": None}
    if not math.isfinite(value):
        return {"valid": False, "reason": "not_finite", "temperature": None}
    if value <= 0.0:
        return {"valid": False, "reason": "non_positive", "temperature": None}
    return {"valid": True, "reason": "ok", "temperature": value}


class TemperatureCalibration:
    """Temperature scaling without refitting: softmax(logits / T)."""

    def __init__(self, temperature: float | None = None) -> None:
        if temperature is None:
            self.temperature: float | None = None
            self.status = "uncalibrated"
            self.reason = "no_temperature_supplied"
            return
        report = validate_temperature(temperature)
        if not report["valid"]:
            self.temperature = None
            self.status = "uncalibrated"
            self.reason = str(report["reason"])
            return
        self.temperature = float(report["temperature"])
        if self.temperature == 1.0:
            self.status = "identity"
            self.reason = "temperature_is_one"
        else:
            self.status = "applied"
            self.reason = "ok"

    @property
    def applied(self) -> bool:
        return self.status in ("applied", "identity")

    def calibrate_logits(self, logits: np.ndarray | list[float]) -> np.ndarray:
        arr = np.asarray(logits, dtype=np.float64)
        if not self.applied or self.temperature is None:
            return arr.copy()
        return arr / self.temperature

    def calibrate_probabilities(self, logits: np.ndarray | list[float]) -> np.ndarray:
        return softmax(self.calibrate_logits(logits))
