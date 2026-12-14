"""Analysis endpoint response schema matching frontend AnalysisResponse contract."""

from __future__ import annotations

from pydantic import Field

from .common import CamelModel


class AnalysisResponse(CamelModel):
    analysisId: str
    predictedClassIndex: int = Field(ge=0, le=4)
    predictedClassName: str
    predictedClassDisplayName: str
    logits: list[float] = Field(min_length=5, max_length=5)
    rawProbabilities: list[float] = Field(min_length=5, max_length=5)
    calibratedProbabilities: list[float] = Field(min_length=5, max_length=5)
    calibrationApplied: bool
    calibrationStatus: str
    confidence: float = Field(ge=0.0, le=1.0)
    normalizedEntropy: float = Field(ge=0.0, le=1.0)
    reviewRequired: bool
    reviewReasons: list[str]
    reviewStatus: str
    confidenceThreshold: float = Field(ge=0.0, le=1.0)
    entropyThreshold: float = Field(ge=0.0, le=1.0)
    gradcamTargetClass: int = Field(ge=0, le=4)
    gradcamTargetLayer: str
    explanationAvailable: bool
    originalImageUrl: str | None = None
    gradcamHeatmapUrl: str | None = None
    gradcamOverlayUrl: str | None = None
    warnings: list[str]
    modelVersion: str
    checkpointHash: str
    preprocessingVersion: str
    calibrationTemperature: float | None = None
    device: str
    precision: str
    processingTimeMs: float = Field(ge=0.0)
