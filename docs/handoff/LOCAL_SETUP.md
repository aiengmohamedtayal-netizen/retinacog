# Local Setup (new developer)

See the root README "Quick Start". Summary:
1. Install Node ≥ 20, pnpm (`corepack enable`), Python 3.12, uv.
2. `pnpm install` and `cd apps/api && uv sync`.
3. Copy `apps/api/.env.example` → `apps/api/.env`, `apps/web/.env.example` → `apps/web/.env`; set `VITE_ANALYSIS_MODE=http`.
4. Place + verify the model ([MODEL_SETUP.md](MODEL_SETUP.md)).
5. `pnpm dev` → web http://localhost:5173, API http://localhost:8000/docs.
6. Upload a fundus image (≥ 320×320 JPEG/PNG, ≤ 10 MB).
7. `pnpm verify` and optionally `pnpm test:e2e`.
