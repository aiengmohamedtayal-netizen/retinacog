"""Experimental Human-in-the-Loop review policy (confidence < 0.40 OR entropy > 0.45)."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from ..core.constants import (
    REASON_EXPLANATION_UNAVAILABLE,
    REASON_HIGH_ENTROPY,
    REASON_LOW_CONFIDENCE,
    REASON_LOW_CONFIDENCE_AND_HIGH_ENTROPY,
    STATUS_NO_REVIEW_FLAG,
)


@dataclass(frozen=True)
class ReviewDecision:
    review_required: bool
    review_reasons: list[str]
    review_status: str


def review_mask(
    confidence_values: np.ndarray | list[float],
    entropy_values: np.ndarray | list[float],
    confidence_threshold: float,
    entropy_threshold: float,
) -> np.ndarray:
    conf = np.asarray(confidence_values, dtype=np.float64).ravel()
    ent = np.asarray(entropy_values, dtype=np.float64).ravel()
    if conf.shape != ent.shape:
        raise ValueError("confidence and entropy must have the same length")
    return (conf < float(confidence_threshold)) | (ent > float(entropy_threshold))


def evaluate_review_policy(
    *,
    confidence_value: float,
    normalized_entropy_value: float,
    confidence_threshold: float,
    entropy_threshold: float,
    explanation_available: bool = True,
) -> ReviewDecision:
    """Evaluate experimental referral policy without ever returning clinical safety claims."""
    low_conf = confidence_value < confidence_threshold
    high_ent = normalized_entropy_value > entropy_threshold

    reasons: list[str] = []
    if low_conf and high_ent:
        reasons.append(REASON_LOW_CONFIDENCE_AND_HIGH_ENTROPY)
    elif low_conf:
        reasons.append(REASON_LOW_CONFIDENCE)
    elif high_ent:
        reasons.append(REASON_HIGH_ENTROPY)

    if not explanation_available:
        reasons.append(REASON_EXPLANATION_UNAVAILABLE)

    review_required = len(reasons) > 0
    status = "REVIEW_REQUIRED" if review_required else STATUS_NO_REVIEW_FLAG
    return ReviewDecision(
        review_required=review_required,
        review_reasons=reasons,
        review_status=status,
    )
