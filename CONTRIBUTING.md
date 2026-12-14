# Contributing

1. Fork / branch from `main`.
2. Install: `pnpm install` and `cd apps/api && uv sync`.
3. Before opening a PR run `pnpm verify` (repo checks, typecheck, lint, tests, build).
   For E2E: `pnpm --filter @retinacog/web exec playwright install chromium && pnpm test:e2e`.
4. Never commit datasets, checkpoints, `.env` files or screenshots of real patient images.
5. Keep ML constants (temperature, thresholds, class order) in sync with `ml/config/` and `models/MODEL_METADATA.json`.
6. Keep academic / non-clinical wording; do not add diagnostic claims.
