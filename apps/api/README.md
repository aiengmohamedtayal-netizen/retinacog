# RetinaCog API (`apps/api/`)

Experimental academic FastAPI service for RetinaCog (**AI315 — Computational Cognitive Science**).
Serves the frozen `EfficientNet-B0` diabetic-retinopathy classifier (`Stage B`, epoch `19`), calibrated uncertainty metrics (`T = 0.9135`), experimental `Human-in-the-Loop` review policy (`confidence < 0.40` or `normalized_entropy > 0.45`), and `Grad-CAM` (`features[-1]`) spatial explainability.

> **Non-Clinical Disclaimer**: RetinaCog is an academic prototype only. It is **not** clinically validated, does **not** diagnose disease, and must **not** be used for clinical decisions.

## Setup with `uv`

```bash
cd apps/api
uv sync --dev
uv run python scripts/download_model.py   # or place verified best_model.pth in ./model/
uv run python scripts/verify_model.py
uv run uvicorn retinacog_api.main:app --host 0.0.0.0 --port 8000
```

## Endpoints

- `GET /health` — liveness probe (does not require model readiness)
- `GET /ready` — readiness probe (`200` when verified model, class mapping, preprocessing, and Cognitive Engine are ready; `503` otherwise)
- `GET /api/v1/model` — verified model metadata, thresholds, and internal/external benchmark notices
- `POST /api/v1/analyze` — `multipart/form-data` (`file`, optional `gradcam_target_class`) returning camelCase `AnalysisResponse`

## Tests & Lint

```bash
uv run pytest
uv run ruff check .
```
