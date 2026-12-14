"""Model metadata response schema (GET /api/v1/model)."""

from __future__ import annotations

from .common import CamelModel


class SplitMetricSummary(CamelModel):
    split: str
    accuracy: float
    correct: int
    total: int
    precision: str
    note: str


class ReviewThresholdsInfo(CamelModel):
    confidenceThreshold: float
    entropyThreshold: float
    rule: str
    experimentalNotice: str


class ModelInfoResponse(CamelModel):
    projectName: str
    courseTitle: str
    academicUseWarning: str
    clinicallyValidated: bool
    architecture: str
    inputShape: list[int]
    inputSpec: str
    classCount: int
    classes: list[str]
    classMapping: dict[str, int]
    trainingApproach: str
    modelVersion: str
    preprocessingVersion: str
    bestStage: str
    bestEpoch: int
    bestValidationMacroF1: float
    checkpointHash: str
    precision: str
    device: str
    calibrationMethod: str
    calibrationTemperature: float
    gradcamTargetLayer: str
    reviewThresholds: ReviewThresholdsInfo
    confidenceThreshold: float
    entropyThreshold: float
    knownLimitation: str
    internalTestAccuracy: float
    internalTestFraction: str
    internalEvaluationPrecision: str
    externalIdridAccuracyApprox: float
    internalTestMetric: SplitMetricSummary
    externalIdridMetric: SplitMetricSummary
