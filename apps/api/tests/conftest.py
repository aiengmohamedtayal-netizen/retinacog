"""Shared pytest fixtures for RetinaCog FastAPI tests."""

from __future__ import annotations

from pathlib import Path

import pytest
from tests.fixtures.image_builders import create_synthetic_checkpoint

from retinacog_api.core.config import API_ROOT, Settings
from retinacog_api.core.constants import (
    EXPECTED_CHECKPOINT_SHA256,
    EXPECTED_CHECKPOINT_SIZE_BYTES,
)


@pytest.fixture(scope="session")
def test_checkpoint_spec(tmp_path_factory: pytest.TempPathFactory) -> tuple[Path, int, str]:
    """Use real verified best_model.pth when present, else build a valid synthetic checkpoint."""
    real_model = API_ROOT / "model" / "best_model.pth"
    if real_model.is_file() and real_model.stat().st_size == EXPECTED_CHECKPOINT_SIZE_BYTES:
        return real_model, EXPECTED_CHECKPOINT_SIZE_BYTES, EXPECTED_CHECKPOINT_SHA256

    tmp_dir = tmp_path_factory.mktemp("synthetic_ckpt")
    return create_synthetic_checkpoint(tmp_dir / "synthetic_best_model.pth")


@pytest.fixture(scope="session")
def test_settings(test_checkpoint_spec: tuple[Path, int, str]) -> Settings:
    path, size_bytes, sha256 = test_checkpoint_spec
    return Settings(
        env="test",
        model_path=path,
        model_size_bytes=size_bytes,
        model_sha256=sha256,
        device="cpu",
        precision="float32",
        cors_origins="http://localhost:5173",
    )
