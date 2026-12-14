"""Contract tests verifying OpenAPI parity, camelCase response fields, and error shapes."""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from tests.fixtures.image_builders import make_png_bytes

from retinacog_api.app_factory import create_app
from retinacog_api.core.config import Settings
from retinacog_api.core.constants import CLASS_NAMES

REPO_ROOT = Path(__file__).resolve().parents[4]
OPENAPI_DOC_PATH = REPO_ROOT / "docs" / "api" / "openapi.json"

REQUIRED_ANALYSIS_KEYS = {
    "analysisId",
    "predictedClassIndex",
    "predictedClassName",
    "predictedClassDisplayName",
    "logits",
    "rawProbabilities",
    "calibratedProbabilities",
    "calibrationApplied",
    "confidence",
    "normalizedEntropy",
    "reviewRequired",
    "reviewReasons",
    "confidenceThreshold",
    "entropyThreshold",
    "gradcamTargetClass",
    "gradcamTargetLayer",
    "explanationAvailable",
    "originalImageUrl",
    "gradcamHeatmapUrl",
    "gradcamOverlayUrl",
    "warnings",
    "modelVersion",
    "checkpointHash",
    "preprocessingVersion",
    "processingTimeMs",
}


def test_exported_openapi_matches_fastapi_app() -> None:
    assert OPENAPI_DOC_PATH.is_file(), f"Missing {OPENAPI_DOC_PATH}"
    live_schema = create_app(Settings(env="test")).openapi()
    doc_schema = json.loads(OPENAPI_DOC_PATH.read_text(encoding="utf-8"))
    assert doc_schema["paths"].keys() == live_schema["paths"].keys()
    assert doc_schema["components"]["schemas"].keys() == live_schema["components"]["schemas"].keys()


def test_analysis_and_error_contract_shapes(test_settings: Settings) -> None:
    app = create_app(test_settings)
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/analyze",
            files={"file": ("contract.png", make_png_bytes(), "image/png")},
        )
        assert res.status_code == 200
        body = res.json()

        missing = REQUIRED_ANALYSIS_KEYS - set(body.keys())
        assert not missing, f"Missing required contract keys: {missing}"

        # Exact camelCase types and ranges expected by apps/web validateHttpAnalysisPayload
        assert isinstance(body["predictedClassIndex"], int)
        assert 0 <= body["predictedClassIndex"] < 5
        assert body["predictedClassName"] == CLASS_NAMES[body["predictedClassIndex"]]
        assert len(body["rawProbabilities"]) == 5
        assert len(body["calibratedProbabilities"]) == 5
        assert len(body["logits"]) == 5
        assert all(0.0 <= p <= 1.0 for p in body["rawProbabilities"])
        assert all(0.0 <= p <= 1.0 for p in body["calibratedProbabilities"])
        assert sum(body["calibratedProbabilities"]) == pytest.approx(1.0, abs=1e-4)
        assert 0.0 <= body["confidence"] <= 1.0
        assert 0.0 <= body["normalizedEntropy"] <= 1.0
        assert body["confidenceThreshold"] == pytest.approx(0.40)
        assert body["entropyThreshold"] == pytest.approx(0.45)

        # Error envelope contract
        err_res = client.post(
            "/api/v1/analyze",
            files={"file": ("bad.txt", b"invalid", "text/plain")},
        )
        assert err_res.status_code == 415
        err_body = err_res.json()
        assert set(err_body.keys()) == {"error"}
        assert {"code", "message", "requestId", "details"} <= set(err_body["error"].keys())
        assert "Traceback" not in err_body["error"]["message"]
        assert "/home/" not in err_body["error"]["message"]
