"""Liveness and readiness response schemas."""

from __future__ import annotations

from .common import CamelModel


class HealthResponse(CamelModel):
    status: str
    service: str
    version: str


class ReadinessChecks(CamelModel):
    modelLoaded: bool
    hashVerified: bool
    classMappingLoaded: bool
    preprocessingReady: bool
    calibrationReady: bool
    gradcamLayerVerified: bool


class ReadinessResponse(CamelModel):
    status: str
    ready: bool
    checks: ReadinessChecks
    device: str | None = None
    precision: str | None = None
