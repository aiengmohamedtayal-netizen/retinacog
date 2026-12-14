# Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| API exits at startup with "SHA-256 mismatch"/"not found" | Model missing or wrong file. Re-download, check `apps/api/model/best_model.pth`, run `verify_model.py`. |
| `/ready` → 503 | Model not initialized; see API logs. |
| UI shows demo badge / mock data | `apps/web/.env` has `VITE_ANALYSIS_MODE=mock`; set `http` and restart `pnpm dev:web`. |
| Browser CORS error | Add your web origin to `RETINACOG_CORS_ORIGINS` and restart API. |
| Port 8000/5173 busy | Stop the other process or change `RETINACOG_PORT` / `--port` and `VITE_API_BASE_URL`. |
| `uv: command not found` | `pip install uv` (or see https://docs.astral.sh/uv/). |
| Playwright cannot launch browser | `pnpm --filter @retinacog/web exec playwright install chromium` (Linux: add `--with-deps`). |
| Upload rejected "INVALID_IMAGE" | Image < 224–320 px, corrupted, or MIME/content mismatch. |
| First analysis slow | CPU inference + Grad-CAM; allow up to ~60 s on weak machines. |
| Docker `web` cannot reach API | `VITE_API_BASE_URL` is used by the browser; keep it `http://localhost:8000`. |
