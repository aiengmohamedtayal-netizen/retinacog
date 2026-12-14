# Testing Guide

| Scope | Command |
| --- | --- |
| Repo gate | `python3 scripts/verify_repository.py --history` |
| Web typecheck / lint / unit / build | `pnpm typecheck && pnpm --filter @retinacog/web lint && pnpm test:web && pnpm build` |
| Web E2E (mock mode, 5 viewports, axe) | `pnpm --filter @retinacog/web exec playwright install chromium && pnpm test:e2e` |
| API lint | `cd apps/api && uv run ruff check .` |
| API unit/integration/contract | `cd apps/api && uv run pytest` (uses a synthetic checkpoint) |
| Real model (local only) | `cd apps/api && uv run pytest -m real_model` (skipped if `best_model.pth` absent) |
| Model verification | `cd apps/api && uv run python scripts/verify_model.py` |
| Smoke | `cd apps/api && uv run python scripts/smoke_test.py` |
| Docker | `docker compose build` |

Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use a system Chrome instead of the Playwright download.
