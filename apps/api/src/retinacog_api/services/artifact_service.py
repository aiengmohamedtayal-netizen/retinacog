"""Model artifact verification and secure streaming download service."""

from __future__ import annotations

import os
import tempfile
import urllib.request
from dataclasses import dataclass
from pathlib import Path

from ..core.logging import get_logger
from ..utils.hashing import sha256_file

logger = get_logger("retinacog_api.services.artifact")


class ArtifactVerificationError(RuntimeError):
    """Raised when a model artifact is missing, wrong size, or fails SHA-256 verification."""


@dataclass(frozen=True)
class VerifiedArtifact:
    path: Path
    size_bytes: int
    sha256: str


def verify_local_model(
    path: str | Path,
    *,
    expected_sha256: str,
    expected_size_bytes: int,
) -> VerifiedArtifact:
    """Verify an existing local checkpoint's size and SHA-256 without executing it."""
    model_path = Path(path)
    if not model_path.is_file():
        raise ArtifactVerificationError(f"Model artifact not found: {model_path.name}")

    size_bytes = model_path.stat().st_size
    if size_bytes != expected_size_bytes:
        raise ArtifactVerificationError(
            f"Model artifact size mismatch: got {size_bytes} bytes, "
            f"expected {expected_size_bytes} bytes"
        )

    digest = sha256_file(model_path)
    if digest.lower() != expected_sha256.lower():
        raise ArtifactVerificationError("Model artifact SHA-256 mismatch")

    return VerifiedArtifact(path=model_path, size_bytes=size_bytes, sha256=digest)


def download_model_artifact(
    *,
    target_path: str | Path,
    download_url: str,
    expected_sha256: str,
    expected_size_bytes: int,
    timeout_sec: int = 120,
) -> VerifiedArtifact:
    """Reuse verified local model or stream-download and verify size + SHA-256."""
    dest = Path(target_path)
    if dest.is_file():
        try:
            verified = verify_local_model(
                dest,
                expected_sha256=expected_sha256,
                expected_size_bytes=expected_size_bytes,
            )
            logger.info("Reusing verified local model artifact")
            return verified
        except ArtifactVerificationError as exc:
            raise ArtifactVerificationError(
                f"Existing file at target path failed verification: {exc}"
            ) from exc

    clean_url = download_url.strip()
    if not clean_url:
        raise ArtifactVerificationError(
            "Model checkpoint is missing locally and RETINACOG_MODEL_URL is not configured"
        )
    if not clean_url.startswith(("https://", "http://")):
        raise ArtifactVerificationError("RETINACOG_MODEL_URL must use http:// or https://")

    dest.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".download_model_", suffix=".tmp", dir=str(dest.parent))
    tmp_path = Path(tmp_name)

    try:
        total_written = 0
        request = urllib.request.Request(
            clean_url,
            headers={"User-Agent": "RetinaCog-ArtifactDownloader/0.6.0"},
        )
        with os.fdopen(fd, "wb") as out_file:
            with urllib.request.urlopen(request, timeout=timeout_sec) as response:
                while True:
                    chunk = response.read(1 << 20)
                    if not chunk:
                        break
                    total_written += len(chunk)
                    if total_written > expected_size_bytes:
                        raise ArtifactVerificationError(
                            "Downloaded model exceeds expected byte size; aborting"
                        )
                    out_file.write(chunk)
            out_file.flush()
            os.fsync(out_file.fileno())

        verified = verify_local_model(
            tmp_path,
            expected_sha256=expected_sha256,
            expected_size_bytes=expected_size_bytes,
        )
        os.replace(tmp_path, dest)
        logger.info("Downloaded and verified model artifact successfully")
        return VerifiedArtifact(path=dest, size_bytes=verified.size_bytes, sha256=verified.sha256)
    except Exception as exc:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
        if isinstance(exc, ArtifactVerificationError):
            raise
        raise ArtifactVerificationError(
            f"Failed to retrieve model artifact: {type(exc).__name__}"
        ) from exc
