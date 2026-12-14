# Changelog

## 0.6.0 — Phase 06 (frontend + backend + delivery)
- React/TypeScript RTL frontend (`apps/web`): analysis, model info, methodology, dark/light themes.
- FastAPI backend (`apps/api`): `/health`, `/ready`, `/api/v1/model`, `/api/v1/analyze`; frozen EfficientNet-B0,
  temperature calibration, entropy-based review policy, Grad-CAM.
- HTTP integration with the frontend (`VITE_ANALYSIS_MODE=http`).
- Local-first delivery: root scripts, Docker Compose, CI, repository verification, handoff docs.
