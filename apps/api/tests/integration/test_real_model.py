"""Real-checkpoint tests. Run locally only: `uv run pytest -m real_model`.

Skipped automatically when apps/api/model/best_model.pth is not present
(e.g. GitHub Actions, where the checkpoint is intentionally unavailable).
"""

from __future__ import annotations

import hashlib

import pytest
from fastapi.testclient import TestClient
from tests.fixtures.image_builders import make_jpeg_bytes

from retinacog_api.app_factory import create_app
from retinacog_api.core.config import Settings
from retinacog_api.core.constants import (
    CLASS_NAMES,
    EXPECTED_CHECKPOINT_SHA256,
    EXPECTED_CHECKPOINT_SIZE_BYTES,
)

SETTINGS = Settings(env="test", device="cpu")
pytestmark = [
    pytest.mark.real_model,
    pytest.mark.skipif(
        not SETTINGS.model_path.is_file(),
        reason="real checkpoint not present (see docs/handoff/MODEL_SETUP.md)",
    ),
]


def test_real_checkpoint_size_and_hash() -> None:
    path = SETTINGS.model_path
    assert path.stat().st_size == EXPECTED_CHECKPOINT_SIZE_BYTES
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            digest.update(chunk)
    assert digest.hexdigest() == EXPECTED_CHECKPOINT_SHA256


def test_real_model_end_to_end_analysis() -> None:
    with TestClient(create_app(SETTINGS)) as client:
        assert client.get("/ready").json()["ready"] is True
        info = client.get("/api/v1/model").json()
        assert info["architecture"] == "EfficientNet-B0"
        assert info["precision"] == "float32"
        assert info["calibrationTemperature"] == pytest.approx(0.9135)

        res = client.post(
            "/api/v1/analyze",
            files={"file": ("fundus.jpg", make_jpeg_bytes(width=400, height=400), "image/jpeg")},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["predictedClassName"] in CLASS_NAMES
        assert len(body["calibratedProbabilities"]) == 5
        assert sum(body["calibratedProbabilities"]) == pytest.approx(1.0, abs=1e-4)
        assert body["explanationAvailable"] is True
        assert body["gradcamOverlayUrl"].startswith("data:image/png;base64,")
