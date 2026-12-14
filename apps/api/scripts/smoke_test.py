"""End-to-end local smoke test against the real frozen checkpoint using an in-memory PNG."""

from __future__ import annotations

import io
import json
import sys

from fastapi.testclient import TestClient
from PIL import Image, ImageDraw

from retinacog_api.app_factory import create_app


def _make_synthetic_fundus_png() -> bytes:
    img = Image.new("RGB", (320, 320), (8, 8, 8))
    draw = ImageDraw.Draw(img)
    draw.ellipse((30, 30, 290, 290), fill=(168, 84, 48))
    draw.ellipse((200, 130, 248, 178), fill=(235, 200, 130))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def main() -> int:
    app = create_app()
    with TestClient(app) as client:
        health = client.get("/health")
        ready = client.get("/ready")
        model_info = client.get("/api/v1/model")
        png_bytes = _make_synthetic_fundus_png()
        analysis = client.post(
            "/api/v1/analyze",
            files={"file": ("synthetic_smoke.png", png_bytes, "image/png")},
        )

    print("GET /health:", health.status_code, health.json())
    print("GET /ready:", ready.status_code, ready.json())
    print("GET /api/v1/model:", model_info.status_code, model_info.json()["checkpointHash"])
    if analysis.status_code != 200:
        print("POST /api/v1/analyze FAILED:", analysis.status_code, analysis.text, file=sys.stderr)
        return 1

    payload = analysis.json()
    summary = {k: v for k, v in payload.items() if not str(k).endswith("Url")}
    print("POST /api/v1/analyze:", analysis.status_code, json.dumps(summary, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
