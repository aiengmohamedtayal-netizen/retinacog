"""Integration tests for lifespan, endpoints, validation, Grad-CAM fallback, and concurrency."""

from __future__ import annotations

import base64
import io
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from tests.fixtures.image_builders import make_jpeg_bytes, make_png_bytes

from retinacog_api.app_factory import create_app
from retinacog_api.core.config import Settings
from retinacog_api.core.constants import CLASS_NAMES
from retinacog_api.services.artifact_service import ArtifactVerificationError


def test_startup_fails_when_model_missing_or_wrong_hash(
    tmp_path: Path, test_checkpoint_spec: tuple[Path, int, str]
) -> None:
    missing_settings = Settings(
        env="test",
        model_path=tmp_path / "does_not_exist.pth",
        device="cpu",
    )
    with pytest.raises(ArtifactVerificationError):
        with TestClient(create_app(missing_settings)):
            pass

    real_path, real_size, _ = test_checkpoint_spec
    bad_hash_settings = Settings(
        env="test",
        model_path=real_path,
        model_size_bytes=real_size,
        model_sha256="f" * 64,
        device="cpu",
    )
    with pytest.raises(ArtifactVerificationError, match="SHA-256 mismatch"):
        with TestClient(create_app(bad_hash_settings)):
            pass


def test_liveness_and_readiness_when_not_initialized() -> None:
    # Calling app without running lifespan (simulates model not ready / uninitialized container)
    app = create_app(Settings(env="test"))
    client = TestClient(app, raise_server_exceptions=False)

    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    ready = client.get("/ready")
    assert ready.status_code == 503
    assert ready.json()["ready"] is False

    resp = client.post(
        "/api/v1/analyze",
        files={"file": ("fundus.jpg", make_jpeg_bytes(), "image/jpeg")},
    )
    assert resp.status_code == 503
    assert resp.json()["error"]["code"] == "MODEL_NOT_READY"


def test_endpoints_valid_jpeg_png_exif_and_error_cases(test_settings: Settings) -> None:
    app = create_app(test_settings)
    with TestClient(app) as client:
        # Liveness + readiness + model metadata
        assert client.get("/health").status_code == 200
        ready = client.get("/ready")
        assert ready.status_code == 200
        assert ready.json()["ready"] is True

        model_info = client.get("/api/v1/model")
        assert model_info.status_code == 200
        mdata = model_info.json()
        assert mdata["architecture"] == "EfficientNet-B0"
        assert mdata["bestStage"] == "Stage B"
        assert mdata["bestEpoch"] == 19
        assert mdata["precision"] == "float32"
        assert mdata["calibrationTemperature"] == pytest.approx(0.9135)
        assert mdata["internalTestMetric"]["accuracy"] == pytest.approx(0.7678)
        assert len(mdata["classes"]) == 5

        # Valid JPEG with EXIF metadata -> EXIF must be stripped from output derivative
        jpeg_payload = make_jpeg_bytes(width=360, height=300, with_exif_orientation=3)
        res_jpg = client.post(
            "/api/v1/analyze",
            files={"file": ("patient_sensitive_name.jpg", jpeg_payload, "image/jpeg")},
        )
        assert res_jpg.status_code == 200
        jbody = res_jpg.json()
        assert "patient_sensitive_name" not in jbody["analysisId"]
        assert jbody["predictedClassName"] in CLASS_NAMES
        assert len(jbody["calibratedProbabilities"]) == 5
        assert sum(jbody["calibratedProbabilities"]) == pytest.approx(1.0, abs=1e-4)
        assert jbody["explanationAvailable"] is True
        assert jbody["gradcamOverlayUrl"].startswith("data:image/png;base64,")

        orig_b64 = jbody["originalImageUrl"].split(",", 1)[1]
        orig_img = Image.open(io.BytesIO(base64.b64decode(orig_b64)))
        assert len(orig_img.getexif()) == 0

        # Valid PNG
        res_png = client.post(
            "/api/v1/analyze",
            files={"file": ("sample.png", make_png_bytes(), "image/png")},
        )
        assert res_png.status_code == 200
        assert res_png.json()["explanationAvailable"] is True

        # Invalid text file
        res_txt = client.post(
            "/api/v1/analyze",
            files={"file": ("notes.txt", b"hello world", "text/plain")},
        )
        assert res_txt.status_code == 415
        assert res_txt.json()["error"]["code"] == "UNSUPPORTED_MEDIA_TYPE"

        # MIME mismatch: JPEG bytes declared as image/png
        res_mismatch = client.post(
            "/api/v1/analyze",
            files={"file": ("fake.png", jpeg_payload, "image/png")},
        )
        assert res_mismatch.status_code == 400
        assert res_mismatch.json()["error"]["code"] == "INVALID_IMAGE"

        # Corrupted JPEG bytes
        res_corrupt = client.post(
            "/api/v1/analyze",
            files={"file": ("broken.jpg", b"\xff\xd8\xff\xe0corrupted", "image/jpeg")},
        )
        assert res_corrupt.status_code == 400
        assert res_corrupt.json()["error"]["code"] == "INVALID_IMAGE"

        # Empty file
        res_empty = client.post(
            "/api/v1/analyze",
            files={"file": ("empty.jpg", b"", "image/jpeg")},
        )
        assert res_empty.status_code == 400
        assert res_empty.json()["error"]["code"] == "EMPTY_FILE"

        # Invalid target class
        res_target = client.post(
            "/api/v1/analyze",
            data={"gradcam_target_class": "9"},
            files={"file": ("ok.jpg", jpeg_payload, "image/jpeg")},
        )
        assert res_target.status_code == 400
        assert res_target.json()["error"]["code"] == "INVALID_TARGET_CLASS"


def test_oversized_file_and_gradcam_unavailable_fallback(
    test_checkpoint_spec: tuple[Path, int, str],
) -> None:
    path, size_bytes, sha256 = test_checkpoint_spec
    tight_settings = Settings(
        env="test",
        model_path=path,
        model_size_bytes=size_bytes,
        model_sha256=sha256,
        device="cpu",
        precision="float32",
        max_upload_mb=1,
        gradcam_enabled=False,
    )
    app = create_app(tight_settings)
    with TestClient(app) as client:
        # Grad-CAM disabled -> EXPLANATION_UNAVAILABLE + reviewRequired=True
        res_no_cam = client.post(
            "/api/v1/analyze",
            files={"file": ("ok.png", make_png_bytes(), "image/png")},
        )
        assert res_no_cam.status_code == 200
        body = res_no_cam.json()
        assert body["explanationAvailable"] is False
        assert body["gradcamOverlayUrl"] is None
        assert body["reviewRequired"] is True
        assert "EXPLANATION_UNAVAILABLE" in body["reviewReasons"]

        # Oversized file (> 1 MB)
        oversized = b"\x89PNG\r\n\x1a\n" + (b"\x00" * (1024 * 1024 + 512))
        res_big = client.post(
            "/api/v1/analyze",
            files={"file": ("huge.png", oversized, "image/png")},
        )
        assert res_big.status_code == 413
        assert res_big.json()["error"]["code"] == "FILE_TOO_LARGE"


def test_concurrent_requests_produce_consistent_outputs(test_settings: Settings) -> None:
    app = create_app(test_settings)
    png_bytes = make_png_bytes(width=300, height=300)

    with TestClient(app) as client:
        def _send_one(_: int) -> dict[str, object]:
            r = client.post(
                "/api/v1/analyze",
                files={"file": ("concurrent.png", png_bytes, "image/png")},
            )
            assert r.status_code == 200
            return r.json()  # type: ignore[no-any-return]

        with ThreadPoolExecutor(max_workers=4) as pool:
            results = list(pool.map(_send_one, range(4)))

        first = results[0]
        for item in results[1:]:
            assert item["predictedClassIndex"] == first["predictedClassIndex"]
            assert item["calibratedProbabilities"] == pytest.approx(
                first["calibratedProbabilities"], abs=1e-6
            )
            assert item["explanationAvailable"] is True
