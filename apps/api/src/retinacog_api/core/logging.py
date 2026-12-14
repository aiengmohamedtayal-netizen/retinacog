"""Structured privacy-preserving JSON logging.

Never logs image bytes, base64 strings, EXIF metadata, patient identifiers,
signed URLs, secrets, or full probability arrays.
"""

from __future__ import annotations

import json
import logging
import sys
from datetime import UTC, datetime
from typing import Any

RESERVED_EXTRA_KEYS = (
    "request_id",
    "endpoint",
    "method",
    "status_code",
    "duration_ms",
    "model_ready",
    "device",
    "error_code",
)


class StructuredJsonFormatter(logging.Formatter):
    """Formats log records as single-line JSON with safe operational fields only."""

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "timestamp": datetime.now(UTC).isoformat(timespec="milliseconds"),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        for key in RESERVED_EXTRA_KEYS:
            value = getattr(record, key, None)
            if value is not None:
                payload[key] = value
        return json.dumps(payload, ensure_ascii=False)


def configure_logging(level: str = "INFO") -> logging.Logger:
    """Configure root retinacog_api logger with structured JSON output."""
    logger = logging.getLogger("retinacog_api")
    logger.setLevel(getattr(logging, level.upper(), logging.INFO))
    logger.propagate = False

    if not logger.handlers:
        handler = logging.StreamHandler(sys.stdout)
        handler.setFormatter(StructuredJsonFormatter())
        logger.addHandler(handler)
    else:
        for handler in logger.handlers:
            handler.setFormatter(StructuredJsonFormatter())

    return logger


def get_logger(name: str = "retinacog_api") -> logging.Logger:
    return logging.getLogger(name)
