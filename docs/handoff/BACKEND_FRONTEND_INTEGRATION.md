# Backend ↔ Frontend Integration

- Frontend mode: `VITE_ANALYSIS_MODE=http`, base URL `VITE_API_BASE_URL` (default `http://localhost:8000`).
- Flow: `GET /ready` → `POST /api/v1/analyze` (multipart `file`, optional form `gradcam_target_class`), 60 s timeout, **no automatic retry**.
- Errors: structured `{error:{code,message}}` mapped to Arabic messages; `MODEL_NOT_READY` and `API unavailable` banners; Grad-CAM failure → "Explanation Unavailable".
- Mock mode shows a "demo" badge; HTTP-mode real results never do.
- CORS: backend allows `RETINACOG_CORS_ORIGINS` (default `localhost:5173`, `127.0.0.1:5173`).
- Contract: [docs/api/analysis-contract.md](../api/analysis-contract.md), [openapi.json](../api/openapi.json).
