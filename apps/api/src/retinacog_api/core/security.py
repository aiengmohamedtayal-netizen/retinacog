"""Security constants and helpers for upload validation and response headers."""

from __future__ import annotations

ALLOWED_MIME_TYPES: frozenset[str] = frozenset({"image/jpeg", "image/png"})
ALLOWED_EXTENSIONS: frozenset[str] = frozenset({".jpg", ".jpeg", ".png"})
EXTENSION_TO_PIL_FORMATS: dict[str, frozenset[str]] = {
    ".jpg": frozenset({"JPEG"}),
    ".jpeg": frozenset({"JPEG"}),
    ".png": frozenset({"PNG"}),
}
MIME_TO_PIL_FORMATS: dict[str, frozenset[str]] = {
    "image/jpeg": frozenset({"JPEG"}),
    "image/png": frozenset({"PNG"}),
}

# Protects against decompression bombs (~40 MP cap, well above any retinal fundus photo)
MAX_IMAGE_PIXELS = 40_000_000
MIN_IMAGE_DIMENSION = 8

SECURITY_HEADERS: dict[str, str] = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Cache-Control": "no-store",
}
