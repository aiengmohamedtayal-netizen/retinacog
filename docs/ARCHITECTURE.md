# Architecture

```
apps/web (React 19, Vite, Tailwind, TanStack Query)
  └─ services/analysis-service  ─ mock | http (VITE_ANALYSIS_MODE)
        └─ http-analysis-service → GET /ready, POST /api/v1/analyze (multipart)
apps/api (FastAPI, src/retinacog_api)
  api/        routes, errors, middleware (request id, size limit)
  services/   image validation, artifact verification, analysis orchestration
  ml/         preprocessing → EfficientNet-B0 → temperature → uncertainty → review policy → Grad-CAM
  core/       settings (RETINACOG_*), constants (verified ML constants), lifespan, logging
```
- The checkpoint is verified (size + SHA-256) once at startup; the app refuses to start otherwise.
- `/ready` is 503 until the model container is initialized.
- Images are processed in memory; no persistence.
- Lightweight ML configs live in `ml/config/`; provenance in `docs/ml-provenance.md`.
