"""Unit tests for settings validation, SHA-256 checking, and artifact retrieval."""

from __future__ import annotations

import hashlib
import io
from pathlib import Path
from typing import Any

import pytest
from pydantic import ValidationError

from retinacog_api.core.config import Settings
from retinacog_api.core.constants import (
    EXPECTED_CHECKPOINT_SHA256,
    EXPECTED_CHECKPOINT_SIZE_BYTES,
)
from retinacog_api.services.artifact_service import (
    ArtifactVerificationError,
    download_model_artifact,
    verify_local_model,
)
from retinacog_api.utils.hashing import sha256_file


class _FakeHttpResponse(io.BytesIO):
    def __enter__(self) -> _FakeHttpResponse:
        return self

    def __exit__(self, *_args: Any) -> bool:
        self.close()
        return False


def test_settings_rejects_invalid_values() -> None:
    with pytest.raises(ValidationError):
        Settings(temperature=0.0)
    with pytest.raises(ValidationError):
        Settings(temperature=-1.0)
    with pytest.raises(ValidationError):
        Settings(confidence_threshold=1.2)
    with pytest.raises(ValidationError):
        Settings(entropy_threshold=-0.1)
    with pytest.raises(ValidationError):
        Settings(model_sha256="not-a-sha")
    with pytest.raises(ValidationError):
        Settings(precision="float16")  # type: ignore[arg-type]
    with pytest.raises(ValidationError):
        Settings(env="production", cors_origins="*")


def test_settings_preserves_verified_defaults() -> None:
    s = Settings()
    assert s.model_sha256 == EXPECTED_CHECKPOINT_SHA256
    assert s.model_size_bytes == EXPECTED_CHECKPOINT_SIZE_BYTES
    assert s.temperature == pytest.approx(0.9135)
    assert s.confidence_threshold == pytest.approx(0.40)
    assert s.entropy_threshold == pytest.approx(0.45)
    assert s.precision == "float32"


def test_sha256_and_verify_local_model(tmp_path: Path) -> None:
    artifact = tmp_path / "weights.pth"
    payload = b"retinacog-test-weights-payload"
    artifact.write_bytes(payload)
    expected_sha = hashlib.sha256(payload).hexdigest()

    assert sha256_file(artifact) == expected_sha
    verified = verify_local_model(
        artifact,
        expected_sha256=expected_sha,
        expected_size_bytes=len(payload),
    )
    assert verified.sha256 == expected_sha
    assert verified.size_bytes == len(payload)

    with pytest.raises(ArtifactVerificationError, match="not found"):
        verify_local_model(
            tmp_path / "missing.pth",
            expected_sha256=expected_sha,
            expected_size_bytes=len(payload),
        )

    with pytest.raises(ArtifactVerificationError, match="size mismatch"):
        verify_local_model(
            artifact,
            expected_sha256=expected_sha,
            expected_size_bytes=len(payload) + 1,
        )

    with pytest.raises(ArtifactVerificationError, match="SHA-256 mismatch"):
        verify_local_model(
            artifact,
            expected_sha256="0" * 64,
            expected_size_bytes=len(payload),
        )


def test_download_model_artifact_verifies_and_cleans_up_temp_files(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    good_bytes = b"verified-model-bytes-123456"
    good_sha = hashlib.sha256(good_bytes).hexdigest()

    monkeypatch.setattr(
        "urllib.request.urlopen",
        lambda _req, timeout=120: _FakeHttpResponse(good_bytes),
    )

    dest = tmp_path / "model" / "best_model.pth"
    verified = download_model_artifact(
        target_path=dest,
        download_url="https://example.invalid/best_model.pth",
        expected_sha256=good_sha,
        expected_size_bytes=len(good_bytes),
    )
    assert dest.is_file()
    assert verified.sha256 == good_sha
    assert list(dest.parent.glob(".download_model_*.tmp")) == []

    # Reuses verified local artifact without invoking network
    def _fail_urlopen(*_args: Any, **_kwargs: Any) -> Any:
        raise AssertionError("Should not re-download verified local artifact")

    monkeypatch.setattr("urllib.request.urlopen", _fail_urlopen)
    reused = download_model_artifact(
        target_path=dest,
        download_url="https://example.invalid/best_model.pth",
        expected_sha256=good_sha,
        expected_size_bytes=len(good_bytes),
    )
    assert reused.path == dest

    # Rejects hash mismatch on fresh download and leaves no temp/target file
    monkeypatch.setattr(
        "urllib.request.urlopen",
        lambda _req, timeout=120: _FakeHttpResponse(b"tampered-bytes-exactly-27b!"),
    )
    bad_dest = tmp_path / "model" / "bad_model.pth"
    with pytest.raises(ArtifactVerificationError, match="SHA-256 mismatch"):
        download_model_artifact(
            target_path=bad_dest,
            download_url="https://example.invalid/bad.pth",
            expected_sha256=good_sha,
            expected_size_bytes=27,
        )
    assert not bad_dest.exists()
    assert list(bad_dest.parent.glob(".download_model_*.tmp")) == []

    with pytest.raises(ArtifactVerificationError, match="http:// or https://"):
        download_model_artifact(
            target_path=tmp_path / "model" / "ftp.pth",
            download_url="file:///etc/passwd",
            expected_sha256=good_sha,
            expected_size_bytes=len(good_bytes),
        )
