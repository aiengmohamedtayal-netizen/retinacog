"""Structured API error envelope schema (Section 18)."""

from __future__ import annotations

from typing import Any

from .common import CamelModel


class ErrorDetail(CamelModel):
    code: str
    message: str
    requestId: str
    details: dict[str, Any] = {}


class ErrorResponse(CamelModel):
    error: ErrorDetail
